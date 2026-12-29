export async function openAdminNavigation(page) {
  const sidebar = page.locator(".admin-sidebar");
  await sidebar.waitFor();
  const open = sidebar.getByRole("button", {
    name: /^(Abrir menu|Open menu)$/,
  });
  if (await open.isVisible()) await open.click();
}

export async function clickAdminNavigation(page, control) {
  await openAdminNavigation(page);
  await control.click();
}

export async function openAdminProjects(page) {
  await clickAdminNavigation(
    page,
    page.locator(".admin-tabs").getByRole("button", {
      name: "Projetos",
      exact: true,
    }),
  );
}
