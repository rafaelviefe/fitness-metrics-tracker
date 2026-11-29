# Project Roadmap

[ ] ID: 001: Modify the `WeightStatistics` interface in `src/features/weight/utils/weight-utils.ts` to include a new optional field: `progressToTarget: number | null;`.
[ ] ID: 002: Update the signature of the `refreshWeightStatistics` function in `src/features/weight/utils/weight-utils.ts` to accept an additional parameter: `targetWeight: number | null`.
[ ] ID: 003: Implement the calculation for `progressToTarget` within the `refreshWeightStatistics` function in `src/features/weight/utils/weight-utils.ts`. If both `latest` record and `targetWeight` are available, calculate `latest.weight - targetWeight`; otherwise, set `progressToTarget` to `null`.
[ ] ID: 004: Update the `updateAllStatistics` callback in `src/app/page.tsx` to pass the current `targetWeight` state to the `refreshWeightStatistics` function.
[ ] ID: 005: Add a new optional prop `progressValue?: number | null;` to the `WeightStatisticsCardProps` interface in `src/features/weight/components/WeightStatisticsCard.tsx`.
[ ] ID: 006: Modify the rendering logic within the `WeightStatisticsCard` component in `src/features/weight/components/WeightStatisticsCard.tsx` to check for and display `progressValue` if it is present and not null. Prioritize `targetValue` first, then `progressValue`, then `averageValue`, then `record`. Format `progressValue` to one decimal place with the correct unit.