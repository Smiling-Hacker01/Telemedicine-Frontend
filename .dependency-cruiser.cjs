/** Module boundaries (see docs/FRONTEND_ARCHITECTURE.md §3). */
const layer = (name, from, forbidden) => ({
  name,
  severity: "error",
  from: { path: from },
  to: { path: forbidden },
});

module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "feature-private",
      comment: "Another feature is reached only through its index.ts.",
      severity: "error",
      from: { path: "^src/features/([^/]+)/" },
      to: {
        path: "^src/features/[^/]+/.+",
        pathNot: [
          "^src/features/$1/",
          "^src/features/[^/]+/(index|server)\\.ts$",
        ],
      },
    },
    {
      name: "feature-private-outside",
      severity: "error",
      from: { path: "^src/", pathNot: "^src/features/" },
      to: {
        path: "^src/features/[^/]+/.+",
        pathNot: "^src/features/[^/]+/(index|server)\\.ts$",
      },
    },
    layer(
      "ui-is-a-leaf",
      "^src/components/ui/",
      "^src/(app|layouts|features|providers|config|components/shared)/",
    ),
    layer(
      "shared-components",
      "^src/components/shared/",
      "^src/(app|layouts|features|providers)/",
    ),
    layer(
      "lib-is-infrastructure",
      "^src/lib/",
      "^src/(app|layouts|features|providers|components)/",
    ),
    layer(
      "config-is-a-leaf",
      "^src/config/",
      "^src/(app|layouts|features|providers|components)/",
    ),
    layer("features-not-up", "^src/features/", "^src/(app|layouts|providers)/"),
    layer("layouts-not-app", "^src/layouts/", "^src/app/"),
    layer("providers", "^src/providers/", "^src/(app|layouts|features)/"),
    {
      name: "no-test-code-in-app",
      severity: "error",
      from: { path: "^src/", pathNot: "\\.test\\.tsx?$|/__tests__/" },
      to: { path: "^tests/|msw" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "\\.d\\.ts$" },
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
    },
  },
};
