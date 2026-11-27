// Keep existing UI assertions usable after converting the frontend to ES modules.
export function browser_expression(expression) {
  return `(async () => {
    const { state, system_state, member_state, accounting_period, app, modal,
      API_URL, api, PRESET_MAINTENANCE_IMAGES, visible_pages, load_data, render_shell, render_page,
      admin_overview, driver_overview, accounting_overview, garage_workload,
      has_role, manager, can_operate, can_dispatch, can_finance } =
      await import(new URL('../scripts/browser-test-context.mjs', location.href).href);
    return eval(${JSON.stringify(expression)});
  })()`;
}
