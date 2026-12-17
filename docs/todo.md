# Project Roadmap

[x] ID: 010: Add unit test in `src/features/weight/utils/weight-utils.test.ts` to verify `refreshWeightStatistics` handles average calculation with zero records correctly.
[ ] ID: 011: Add unit test in `src/features/weight/utils/chart-utils.test.ts` to verify `formatWeightDataForChart` sorts duplicate timestamps correctly using record IDs as secondary criteria.
[ ] ID: 012: Add unit test in `src/features/weight/components/AddWeightForm.test.tsx` to verify `AddWeightForm` resets submission error state when input values change.
[ ] ID: 013: Add unit test in `src/features/weight/components/WeightTargetForm.test.tsx` to verify `WeightTargetForm` prevents submission when weight value is NaN or out of bounds.
[ ] ID: 014: Add unit test in `src/components/ui/Input.test.tsx` to verify `Input` component correctly applies disabled styles and prevents focus ring classes when disabled.
[ ] ID: 015: Add unit test in `src/app/page.test.tsx` to verify `Home` page correctly updates statistics and renders chart data when multiple weight records are added.