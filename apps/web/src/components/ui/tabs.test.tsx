import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

describe("Tabs", () => {
  it("should render tabs with triggers and content", async () => {
    await render(
      <Tabs defaultValue="tab1">
        <TabsList>
          <TabsTrigger value="tab1">Tab 1</TabsTrigger>
          <TabsTrigger value="tab2">Tab 2</TabsTrigger>
        </TabsList>
        <TabsContent value="tab1">Content for Tab 1</TabsContent>
        <TabsContent value="tab2">Content for Tab 2</TabsContent>
      </Tabs>
    );

    await expect.element(page.getByText("Tab 1")).toBeInTheDocument();
    await expect.element(page.getByText("Tab 2")).toBeInTheDocument();
    await expect.element(page.getByText("Content for Tab 1")).toBeVisible();
  });

  it("should switch tabs when clicked", async () => {
    await render(
      <Tabs defaultValue="tab1">
        <TabsList>
          <TabsTrigger value="tab1">First Tab</TabsTrigger>
          <TabsTrigger value="tab2">Second Tab</TabsTrigger>
        </TabsList>
        <TabsContent value="tab1">First tab content</TabsContent>
        <TabsContent value="tab2">Second tab content</TabsContent>
      </Tabs>
    );

    // Initially, first tab content is visible
    await expect.element(page.getByText("First tab content")).toBeVisible();

    // Click on second tab
    await userEvent.click(page.getByText("Second Tab"));

    // Second tab content should now be visible
    await expect.element(page.getByText("Second tab content")).toBeVisible();
  });
});
