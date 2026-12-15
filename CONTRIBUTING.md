# Contributing to HealSpeak

Thank you for your interest in improving **HealSpeak**!

## Priority Areas
1. **Native-Speaker Clinical Review**: Reviewing Malayalam (`ml-IN`) and Kannada (`kn-IN`) medical terminology in `lib/mock.ts`, `lib/emergency.ts`, and `app/api/teachback/questions/route.ts`.
2. **Guard Unit Tests**: Expanding edge cases in `lib/guard.test.ts` (units, negations, timing enums).
3. **Synthetic Evaluation Cases**: Adding non-PHI test cases to `lib/evalCases.ts`.

## Guidelines
- Never commit `.env` or real patient data (PHI/PII).
- Keep deterministic safety logic (`lib/guard.ts`, `lib/redact.ts`, `lib/emergency.ts`) free of LLM calls.
- Run `npx tsc --noEmit`, `npm run test:guard`, and `npm run build` before opening a pull request.
