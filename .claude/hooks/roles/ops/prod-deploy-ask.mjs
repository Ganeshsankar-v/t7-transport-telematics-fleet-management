// Rule 05 / Rule 02: production changes need the approvals in place. Starting one asks the person first.
export default function check(ctx) {
  const cmd = ctx.command;
  const prodWorkflow = /\bgh\s+workflow\s+run\b/.test(cmd) && /\b(prod|production)\b/i.test(cmd);
  const prodAws = /\baws\s+(ecs\s+(update-service|run-task|register-task-definition)|cloudformation\s+(deploy|update-stack|delete-stack))\b/.test(cmd) && /\b(prod|production)\b/i.test(cmd);
  if (!prodWorkflow && !prodAws) return null;
  return {
    ask: 'this starts a production change. Production release (Rule 02) needs staging validated and the BA + client approval recorded in APPROVALS_LOG.md. Are they in place?',
  };
}
