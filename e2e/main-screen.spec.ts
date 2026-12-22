import { expect, test } from "@playwright/test";

test("the empty app opens on the main screen", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "No goal yet" }),
  ).toBeVisible();

  const map = page.getByRole("region", { name: "Team map" });
  for (const name of ["PM", "Researcher", "Designer", "Engineer", "QA"]) {
    await expect(map.getByText(name, { exact: true })).toBeVisible();
  }
  await expect(map.locator(".react-flow__edge")).toHaveCount(4);

  await expect(page.getByText("No tasks yet")).toBeVisible();
  await expect(page.getByText("No decisions yet")).toBeVisible();
  expect(errors).toEqual([]);
});

test("the whole team stays visible when the window gets narrower", async ({
  page,
}) => {
  await page.goto("/");
  const qa = page.getByText("Checks the result");
  await expect(qa).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 500, height: 900 });
  await expect(qa).toBeInViewport({ ratio: 1 });
});

test("nothing can be sent or run before the agents are connected", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByLabel("Message")).toBeDisabled();
  for (const name of ["Send", "Pause", "Stop"]) {
    await expect(page.getByRole("button", { name })).toBeDisabled();
  }
  await expect(page.getByText("Usage credits: not checked yet")).toBeVisible();
});
