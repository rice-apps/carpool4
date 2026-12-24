import { expect, test } from "@playwright/test";

test.describe("public privacy policy", () => {
  test.use({ javaScriptEnabled: false });

  test("guests can reach the policy from the homepage without scripts", async ({
    page,
  }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText("Rice Carpool helps");
    const link = footer.getByRole("link", { name: "Privacy Policy" });
    await expect(link).toHaveAttribute("href", "/privacy");
    await link.click();
    await expect(page).toHaveURL("/privacy");
    await expect(
      page.getByRole("heading", { name: "Privacy Policy", level: 1 }),
    ).toBeVisible();
    const policy = page.getByRole("article");
    await expect(policy).toContainText("Google Workspace domain");
    await expect(policy).toContainText("past and canceled rides");
    const email = "team.riceapps@gmail.com";
    await expect(page.getByRole("link", { name: email })).toHaveAttribute(
      "href",
      `mailto:${email}`,
    );
  });
});

test("sign-in links the privacy policy before Google opens", async ({
  page,
}) => {
  await page.goto("/login?next=%2Frides%2Fnew");
  await expect(
    page.getByRole("main").getByRole("button", { name: "Sign in with Google" }),
  ).toBeVisible();
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
    "href",
    "/privacy",
  );
});
