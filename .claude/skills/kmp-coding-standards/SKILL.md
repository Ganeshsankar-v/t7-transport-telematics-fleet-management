---
name: kmp-coding-standards
description: Coding standards for the Kotlin Multiplatform mobile app, owned by the Developer (mobile) and enforced by the Code Reviewer. Shared versus platform code boundaries, architecture, dependency injection, networking, local storage, Compose conventions, error handling and testing. Use when writing, changing or reviewing any file under apps/mobile.
paths:
  - "apps/mobile/**"
---

# Standards: Kotlin Multiplatform mobile (`apps/mobile`)

**Owner:** DEV-MOB (applies) · REV (enforces) · Changes to this skill: a PR approved by the SA.
**Base stack:** Kotlin Multiplatform (Android + iOS), Compose Multiplatform UI, Coroutines + Flow, Ktor client + kotlinx.serialization, Koin (DI), SQLDelight (local DB), multiplatform-settings (small key-value), Kotlin Test + Turbine (unit), Maestro (UI flows), Appium (device functional tests in the pipeline). An ADR overrides these defaults — update this skill through a PR.

**Minimum code, nothing speculative** (Rule 06): no unused exports, abstractions, config options or "future" hooks. Use only for assigned tasks (Rule 01). Networking follows `openapi.yaml`; screens follow the approved `SCR-*` designs.

## Module layout and shared-vs-platform boundary
```
apps/mobile/
  androidApp/                        # Android app shell (flavors, build.gradle.kts)
  iosApp/                            # iOS shell (open in Xcode)
  design/  docs/                     # design references and documentation
  gradle/libs.versions.toml          # all dependencies, used by alias
  shared/                            # the KMP module; all app code lives here
    env/<env>.properties             # environment values, read through AppConfig
    src/
      commonMain/
        composeResources/            # strings (values, values-<locale>), drawables, fonts
        kotlin/<pkg>/
          App.kt                     # root: theme, navigation graph, route wiring
          core/                      # infrastructure with no business meaning
            common/                  # permission store, dispatchers, coroutine scope
            config/                  # AppConfig, AppInfo
            di/                      # Koin: CoreModules, InitKoin, PlatformModule
            locale/                  # language
            navigation/              # AppRoute, AppNavHost, Navigator
            network/                 # http (ApiClient, ApiPaths, AppError), auth, connectivity
            storage/                 # preferences, secure storage
            theme/                   # Theme, colours, typography, presets
            utils/                   # shared formatters, icon/colour lookups
            viewmodel/               # BaseViewModel, LoadableViewModel, UiState
            composable/              # shared widgets, named App<Name>
              # AppAdaptive (window size), AppMainBottomBar (phone bar / tablet rail
              # scaffold), AppSideNavRail, AppFilterSheet (sheet on phone, side panel
              # on tablet), AppOptionGrid, AppButton, AppTextField …
          feature/<feature>/         # one folder per feature
            domain/
              model/                 # pure Kotlin models
              repository/            # repository interfaces
              usecase/               # one class per business action, only when there is real logic
            data/
              remote/                # DTOs and ApiClient calls
              mapper/                # DTO → domain model
              repository/            # RepositoryImpl
            di/                      # the feature's Koin module
            presentation/
              <Name>Screen.kt        # collects state, delegates to widgets
              <Name>ViewModel.kt     # extends BaseViewModel / LoadableViewModel
              <Name>UiState.kt
              composable/            # screen-local composables
      androidMain/                  # Android actuals (*.android.kt)
      iosMain/                      # iOS actuals (*.ios.kt)
      commonTest/                   # ViewModel and use-case tests
      androidHostTest/              # Compose UI tests (phone and tablet configs)
  maestro/                           # flows named after TC-###
```
- **commonMain by default.** Platform code only for APIs that really are platform-specific (secure storage, biometrics, push, file pickers), through `expect`/`actual` or an interface injected per platform.
- `domain` has no dependency on Ktor, SQLDelight or Compose.
- `usecase/`: one class per business action, only where there is real logic beyond a single repository call.
- `data/mapper/` holds DTO → domain model conversion exclusively; mapping never happens inline in the repository implementation or the ViewModel.
- Cross-feature widgets live in `core/composable/`, named `App<Name>`. Screen-local composables stay under the feature's `presentation/composable/`, not prefixed `App`.
- Adaptive (phone/tablet) layout follows the `AppAdaptive` window-size-class pattern (`AppMainBottomBar` on phone, `AppSideNavRail` on tablet) from a single shared screen, not duplicated per form factor.

## Architecture
- MVVM with unidirectional data flow: a ViewModel exposes `StateFlow<UiState>` and receives `UiEvent`; one-off effects go through a `Channel`/`SharedFlow`.
- `UiState` models every state the design shows: loading, content, empty, error, offline.
- Repositories return `Result`-style types (a sealed `AppResult<T>`); exceptions do not cross layers.

## Dependency injection
- Koin modules per feature, plus a core module (`CoreModules`). `InitKoin` starts Koin once at app entry; `PlatformModule` supplies the platform-specific bindings (`expect`/`actual`) each target provides. No service locator calls inside composables or the domain layer.

## Configuration and localization
- Environment values (base URLs, flags, keys) live in `shared/env/<env>.properties` per environment and are read only through `AppConfig`; nothing reads a `.properties` file directly outside it.
- User-facing strings live in `composeResources` (`values`, `values-<locale>` per supported locale) — never hard-coded in a composable. Drawables and fonts are also composeResources, not platform-specific res folders.

## Networking
- One Ktor `HttpClient` configured in `core/network`: base URL from config, JSON (`ignoreUnknownKeys = true`), timeouts, an auth token plugin with a refresh flow per the LLD, and logging with sensitive headers redacted.
- DTOs mirror the OpenAPI schemas exactly. Map the standard error envelope (`error.code`) to domain errors.
- Handle no connectivity explicitly, with the behaviour the flow specifies.

## Local storage
- Tokens and secrets: Android Keystore / EncryptedSharedPreferences and the iOS Keychain, through `expect`/`actual`. **Never** plain settings or the database.
- SQLDelight for structured caches, with versioned migrations.

## Security (OWASP MASVS)
These rules are the coding baseline. SEC's `security-review` (OWASP MASVS, MobSF) is still the release gate. Pinning, screen protection and root/jailbreak checks apply where the LLD requires them. Do not make up these requirements.
- **STORAGE:** tokens as described in *Local storage*. Do not cache personal data in SQLDelight or files unless the LLD allows it. No tokens or personal data in logs, and logging is stripped or off in release builds. Turn off Android backup for sensitive data (`allowBackup="false"` or backup rules that exclude it). Screens the LLD marks sensitive use `FLAG_SECURE` on Android and hide their content in the iOS app switcher.
- **CRYPTO:** platform key stores only (Keystore, Keychain). No keys hard-coded in code or `env/*.properties`, because anything shipped in the app can be extracted. Use a secure random source.
- **AUTH:** the server makes every authorization decision. Biometric unlock releases a Keystore/Keychain-bound key, never a stored boolean. Logout clears tokens, caches and the cached user.
- **NETWORK:** HTTPS only. Android `network_security_config` blocks cleartext. iOS ATS has no exceptions. Never use a trust-all `TrustManager`, a permissive hostname verifier or disabled certificate validation in any shared build. Certificate pinning goes in the Ktor engine only when the LLD requires it.
- **PLATFORM:** set `android:exported="false"` unless a component must be exported. Deep links, intents and URL schemes validate every parameter and never run a privileged action without an authenticated session. WebViews keep JavaScript off unless needed, never load untrusted content with `addJavascriptInterface`, and keep file access off. A `FileProvider` exposes only the paths it needs.
- **CODE:** validate input from the network, deep links and the clipboard. New dependencies follow Rule 05. Release builds are not debuggable and have no debug menus or test endpoints.
- **RESILIENCE:** R8/minification on for Android release builds. Root or jailbreak detection only when the LLD requires it.
- **PRIVACY:** ask only for the permissions the task's feature needs, at the moment it needs them. Collect only the data in the approved scope.

## Compose conventions
- Stateless composables take `state` and `onEvent`; a stateful wrapper wires the ViewModel. Every screen has `@Preview`s covering each state.
- Theme tokens only (colours, typography, spacing from the design system). **No hard-coded values.**
- Accessibility: `contentDescription` on meaningful icons; touch targets ≥ 48dp; support dynamic font size.
- Stable `testTag`s on the elements Maestro needs.

## Naming and style
- ktlint/detekt rules from the repo config. Classes in PascalCase; functions and properties in camelCase; composables in PascalCase; `XxxViewModel`, `XxxRepository`, `XxxUseCase`, `XxxScreen`.

## Testing
- Unit (commonTest): use cases, repositories (fake data sources), ViewModels (Turbine for flows). Coverage on changed shared code: ≥ 80% lines.
- Compose UI (androidHostTest): screen-level tests covering both a phone and a tablet configuration wherever a screen has adaptive (`AppAdaptive`) layout.
- UI: Maestro flows for P1 journeys, named after `TC-###`.

## Before opening the PR
`./gradlew ktlintCheck detekt allTests` and both app builds (Android debug, iOS framework) succeed. Store unit test evidence under `reports/unit-tests/<task-id>/` (alongside Gradle test reports) and quote the commands, results, and evidence path in the PR.

## Teams approval integration

Development runs after build authorization and produces code plus a pull request for an assigned task. Report progress with `send_notification` (development started, feature completed, PR created, build result) and raise blockers/scope violations with `send_error_notification` + `request_human_clarification` (never implement on assumption). The approval step itself is the **PR review** (`pr-review` skill → `send_approval_request` to REV + an authorized human approver): **no merge without that approval, and never approve your own PR.** Full contract: [`docs/teams-approval-flow.md`](../../../docs/teams-approval-flow.md).
