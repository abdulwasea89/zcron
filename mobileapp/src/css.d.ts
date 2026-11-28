// Side-effect stylesheet imports (src/app/_layout.tsx imports "@/global.css").
// Expo normally declares these in the generated, git-ignored expo-env.d.ts,
// which doesn't exist in CI; declaring them here keeps `tsc --noEmit` working
// everywhere.
declare module "*.css";
