# AWS IAM, OIDC, KMS and Secrets Manager for the pipelines

| Field | Value |
|---|---|
| Project | TZ AI Pod — Base Setup (copied into every client project) |
| Version | v0.1 |
| Status | Draft |
| Author (role) | OPS |
| Reviewers (roles) | SEC, SA |
| Approval ref | Pending — review on PR #3 (SEC: Q-012; SA: Q-005) |
| Change reason | First version — WS10; moved out of the `pipeline-setup` skill so the permissions live in one place |
| Template | None matches; reference document |

> Owner: OPS · Used by: `deploy-aws.yml` · Names of variables and secrets: [workflows README](../../../../.github/workflows/README.md) · Overview: [CI/CD Pipeline Guide](ci-cd-pipeline-guide.md)
>
> All values below are `<PLACEHOLDERS>`. Never commit a real account ID, ARN or key to the repo — real values go in AWS and in GitHub environment variables or secrets. Resources are created only under an approved infrastructure task.

## 1. Accounts and environments
| Environment | AWS account (recommended) | GitHub environment | OIDC role |
|---|---|---|---|
| dev | `<DEV_ACCOUNT_ID>` | `dev` | `<project>-gha-deploy-dev` |
| uat | `<UAT_ACCOUNT_ID>` | `uat` | `<project>-gha-deploy-uat` |
| production | `<PROD_ACCOUNT_ID>` | `production` | `<project>-gha-deploy-production` |
| shared images | `<SHARED_ACCOUNT_ID>` or the dev account | — | — |

Separate accounts are recommended; separate ECS clusters in one account is the minimum. ECR repositories are **shared** by all environments so the same digest is deployed everywhere (cross-account pull granted by repository policy).

## 2. GitHub OIDC provider (once per account)
- Provider URL `https://token.actions.githubusercontent.com`, audience `sts.amazonaws.com`.
- No IAM users and no access keys for the pipeline. Ever.

## 3. Trust policy — one role per environment
```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::<ACCOUNT_ID>:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "repo:<ORG>/<REPO>:environment:<ENVIRONMENT>"
      }
    }
  }]
}
```
- `sub` is pinned to **one repository and one GitHub environment**. A branch, PR or fork cannot assume it — only a job running in that environment, which already passed the environment's branch rules and reviewers.
- Use `StringEquals`, never wildcards. Maximum session 1 hour.

## 4. Permission policies
**Common to all three roles** (scoped to the two ECR repositories, the environment's cluster, service and task families):

| Service | Actions | Resource scope |
|---|---|---|
| ECR | `GetAuthorizationToken` | `*` (AWS requires it) |
| ECR | `DescribeRepositories`, `DescribeImages`, `BatchGetImage`, `GetDownloadUrlForLayer`, `BatchCheckLayerAvailability` | the `web` and `api` repositories |
| ECS | `DescribeServices`, `UpdateService` | the environment's services |
| ECS | `DescribeTaskDefinition`, `RegisterTaskDefinition` | `*` (ECS does not support resource scoping for these) — limit with `aws:RequestedRegion` |
| IAM | `PassRole` | only the app's task role and execution role, with `iam:PassedToService = ecs-tasks.amazonaws.com` |
| CloudWatch | `DescribeAlarms` | `*` (read-only; used by the observation window) |
| KMS | `GetPublicKey` | the signing key (cosign verification) |

**Additional per environment:**
| Role | Extra actions | Why |
|---|---|---|
| dev | ECR `InitiateLayerUpload`, `UploadLayerPart`, `CompleteLayerUpload`, `PutImage`; KMS `Sign` | build and push the image, its cosign signature and SBOM attestation; add `passed-dev-*` |
| uat | ECR `PutImage` | add the `passed-uat-*` tag only (no layer upload, so it cannot push a new image) |
| production | **none** | cannot push, tag or sign anything |

`kms:Verify` is **not** needed: cosign fetches the public key with `kms:GetPublicKey` and verifies locally.

## 5. ECR repositories
- Tag mutability **IMMUTABLE** (the pipeline refuses to deploy otherwise). If exclusions are used, they must not match commit SHAs, `passed-*` or `sha256-*` (cosign) tags.
- Scan on push enabled; encryption with KMS.
- Repository policy: allow pull (`BatchGetImage`, `GetDownloadUrlForLayer`, `BatchCheckLayerAvailability`) for the uat and production **task execution roles** and OIDC roles when they are in other accounts.
- Lifecycle policy: see [the guide, section 8](ci-cd-pipeline-guide.md#8-artifacts-retention-and-traceability). Never expire an image that a task definition revision kept for rollback still references.

## 6. KMS signing key (cosign)
- Asymmetric, `ECC_NIST_P256`, usage `SIGN_VERIFY`, in the account that builds (dev or shared).
- Key policy: `kms:Sign` + `kms:GetPublicKey` for the dev OIDC role only; `kms:GetPublicKey` for the uat and production roles (cross-account grant if needed); administration by the account's security admins; **no** `kms:ScheduleKeyDeletion` for anyone outside break-glass.
- Variable `COSIGN_KMS_KEY` = `awskms:///<KEY_ARN_OR_ALIAS_ARN>` (not a secret: the private key never leaves KMS).
- Rotation: asymmetric keys cannot auto-rotate. Rotating means a new key and re-signing the images still in use — a planned change under a task, agreed with SEC.

## 7. ECS task roles
| Role | Allowed | Not allowed |
|---|---|---|
| Task execution role | pull from the two ECR repositories; `secretsmanager:GetSecretValue` / `ssm:GetParameters` on **this app's** secrets only; `kms:Decrypt` on their key; write to its log group | anything else |
| Task role | only the AWS APIs the app itself calls, as listed in the LLD | wildcard actions or resources |

## 8. Secrets Manager / SSM
- One secret per value per environment, named `/<project>/<environment>/<app>/<NAME>`, KMS-encrypted, rotation enabled where the service supports it (for example RDS credentials).
- Referenced from the task definition `secrets:` block by ARN — **never** in `environment:`, never in GitHub, never in the image.
- Checking a secret exists: `aws secretsmanager describe-secret` (metadata only). **Never** run `get-secret-value` to "check" a value.

## 9. Validation (keep the output as evidence)
| Check | Command |
|---|---|
| Role trust pinned to repo + environment | `aws iam get-role --role-name <role> --query Role.AssumeRolePolicyDocument` |
| Role permissions as above | `aws iam list-role-policies` / `get-role-policy`; IAM Access Analyzer policy validation; `aws iam simulate-principal-policy` for `ecr:PutImage` (expect denied for production) |
| ECR immutable, scan on push | `aws ecr describe-repositories --query 'repositories[].[repositoryName,imageTagMutability,imageScanningConfiguration.scanOnPush]'` |
| KMS key spec and policy | `aws kms describe-key`, `aws kms get-key-policy` |
| Secrets exist (names only) | `aws secretsmanager list-secrets --filters Key=name,Values=/<project>/<env>/` |
