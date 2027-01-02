import { MoreVertical } from "lucide-react";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./card";

describe("Card", () => {
  it("should render card with children", async () => {
    await render(<Card>Card content</Card>);

    await expect.element(page.getByText("Card content")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    await render(<Card data-testid="card">Content</Card>);

    const card = page.getByTestId("card");
    await expect.element(card).toHaveAttribute("data-slot", "card");
  });

  it("should render with custom className", async () => {
    await render(<Card className="custom-class">Content</Card>);

    const card = page.getByText("Content");
    await expect.element(card).toHaveClass("custom-class");
  });

  it("should render as div element", async () => {
    await render(<Card data-testid="card">Content</Card>);

    const card = page.getByTestId("card");
    expect(card.element().tagName).toBe("DIV");
  });
});

describe("CardHeader", () => {
  it("should render card header with children", async () => {
    await render(<CardHeader>Header content</CardHeader>);

    await expect.element(page.getByText("Header content")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    await render(<CardHeader data-testid="header">Content</CardHeader>);

    const header = page.getByTestId("header");
    await expect.element(header).toHaveAttribute("data-slot", "card-header");
  });

  it("should render with custom className", async () => {
    await render(<CardHeader className="custom-header">Content</CardHeader>);

    const header = page.getByText("Content");
    await expect.element(header).toHaveClass("custom-header");
  });
});

describe("CardTitle", () => {
  it("should render card title with children", async () => {
    await render(<CardTitle>Title text</CardTitle>);

    await expect.element(page.getByText("Title text")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    await render(<CardTitle data-testid="title">Title</CardTitle>);

    const title = page.getByTestId("title");
    await expect.element(title).toHaveAttribute("data-slot", "card-title");
  });

  it("should render with custom className", async () => {
    await render(<CardTitle className="text-2xl">Title</CardTitle>);

    const title = page.getByText("Title");
    await expect.element(title).toHaveClass("text-2xl");
  });
});

describe("CardDescription", () => {
  it("should render card description with children", async () => {
    await render(<CardDescription>Description text</CardDescription>);

    await expect
      .element(page.getByText("Description text"))
      .toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    await render(
      <CardDescription data-testid="desc">Description</CardDescription>
    );

    const description = page.getByTestId("desc");
    await expect
      .element(description)
      .toHaveAttribute("data-slot", "card-description");
  });

  it("should render with custom className", async () => {
    await render(
      <CardDescription className="text-sm">Description</CardDescription>
    );

    const description = page.getByText("Description");
    await expect.element(description).toHaveClass("text-sm");
  });
});

describe("CardAction", () => {
  it("should render card action with children", async () => {
    await render(
      <CardAction>
        <button>Action</button>
      </CardAction>
    );

    await expect
      .element(page.getByRole("button", { name: "Action" }))
      .toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    await render(<CardAction data-testid="action">Action</CardAction>);

    const action = page.getByTestId("action");
    await expect.element(action).toHaveAttribute("data-slot", "card-action");
  });

  it("should render with custom className", async () => {
    await render(<CardAction className="custom-action">Action</CardAction>);

    const action = page.getByText("Action");
    await expect.element(action).toHaveClass("custom-action");
  });
});

describe("CardContent", () => {
  it("should render card content with children", async () => {
    await render(<CardContent>Main content</CardContent>);

    await expect.element(page.getByText("Main content")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    await render(<CardContent data-testid="content">Content</CardContent>);

    const content = page.getByTestId("content");
    await expect.element(content).toHaveAttribute("data-slot", "card-content");
  });

  it("should render with custom className", async () => {
    await render(<CardContent className="p-8">Content</CardContent>);

    const content = page.getByText("Content");
    await expect.element(content).toHaveClass("p-8");
  });
});

describe("CardFooter", () => {
  it("should render card footer with children", async () => {
    await render(<CardFooter>Footer content</CardFooter>);

    await expect.element(page.getByText("Footer content")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    await render(<CardFooter data-testid="footer">Footer</CardFooter>);

    const footer = page.getByTestId("footer");
    await expect.element(footer).toHaveAttribute("data-slot", "card-footer");
  });

  it("should render with custom className", async () => {
    await render(<CardFooter className="justify-end">Footer</CardFooter>);

    const footer = page.getByText("Footer");
    await expect.element(footer).toHaveClass("justify-end");
  });
});

describe("Card composition", () => {
  it("should render complete card with all components", async () => {
    await render(
      <Card>
        <CardHeader>
          <CardTitle>Asteroid Details</CardTitle>
          <CardDescription>View detailed information</CardDescription>
        </CardHeader>
        <CardContent>
          <p>Main content goes here</p>
        </CardContent>
        <CardFooter>
          <button>View More</button>
        </CardFooter>
      </Card>
    );

    await expect
      .element(page.getByText("Asteroid Details"))
      .toBeInTheDocument();
    await expect
      .element(page.getByText("View detailed information"))
      .toBeInTheDocument();
    await expect
      .element(page.getByText("Main content goes here"))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole("button", { name: "View More" }))
      .toBeInTheDocument();
  });

  it("should render card with header and action", async () => {
    await render(
      <Card>
        <CardHeader>
          <CardTitle>System Status</CardTitle>
          <CardDescription>Real-time monitoring</CardDescription>
          <CardAction>
            <button aria-label="More options">
              <MoreVertical />
            </button>
          </CardAction>
        </CardHeader>
      </Card>
    );

    await expect.element(page.getByText("System Status")).toBeInTheDocument();
    await expect
      .element(page.getByText("Real-time monitoring"))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole("button", { name: "More options" }))
      .toBeInTheDocument();
  });

  it("should render card with only content", async () => {
    await render(
      <Card>
        <CardContent>
          <div>Content only card</div>
        </CardContent>
      </Card>
    );

    await expect
      .element(page.getByText("Content only card"))
      .toBeInTheDocument();
  });

  it("should render card with header and content only", async () => {
    await render(
      <Card>
        <CardHeader>
          <CardTitle>Quick Stats</CardTitle>
        </CardHeader>
        <CardContent>
          <p>47 objects tracked</p>
        </CardContent>
      </Card>
    );

    await expect.element(page.getByText("Quick Stats")).toBeInTheDocument();
    await expect
      .element(page.getByText("47 objects tracked"))
      .toBeInTheDocument();
  });

  it("should render multiple cards", async () => {
    await render(
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Card 1</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Card 2</CardTitle>
          </CardHeader>
        </Card>
      </div>
    );

    await expect.element(page.getByText("Card 1")).toBeInTheDocument();
    await expect.element(page.getByText("Card 2")).toBeInTheDocument();
  });

  it("should render card with complex content structure", async () => {
    await render(
      <Card>
        <CardHeader>
          <CardTitle>99942 Apophis</CardTitle>
          <CardDescription>Legendary</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div>
              <span>Size:</span>
              <span>310-340 meters</span>
            </div>
            <div>
              <span>Close Approach:</span>
              <span>April 13, 2029</span>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <button>View Trajectory</button>
        </CardFooter>
      </Card>
    );

    await expect.element(page.getByText("99942 Apophis")).toBeInTheDocument();
    await expect.element(page.getByText("Legendary")).toBeInTheDocument();
    await expect.element(page.getByText("Size:")).toBeInTheDocument();
    await expect.element(page.getByText("310-340 meters")).toBeInTheDocument();
    await expect.element(page.getByText("Close Approach:")).toBeInTheDocument();
    await expect.element(page.getByText("April 13, 2029")).toBeInTheDocument();
    await expect
      .element(page.getByRole("button", { name: "View Trajectory" }))
      .toBeInTheDocument();
  });

  it.skip("should apply custom border styling", async () => {
    await render(
      <Card className="border-amber-500/50 bg-amber-500/5">
        <CardContent>Close Approach</CardContent>
      </Card>
    );

    const card = page.getByText("Close Approach").element()
      .parentElement?.parentElement;
    expect(card).toHaveClass("border-amber-500/50");
    expect(card).toHaveClass("bg-amber-500/5");
  });

  it("should preserve additional HTML attributes", async () => {
    await render(
      <Card data-testid="custom-card" id="asteroid-card">
        <CardContent>Content</CardContent>
      </Card>
    );

    const card = page.getByTestId("custom-card");
    await expect.element(card).toHaveAttribute("id", "asteroid-card");
  });

  it("should render nested content correctly", async () => {
    await render(
      <Card>
        <CardContent>
          <div>
            <p>Paragraph 1</p>
            <p>Paragraph 2</p>
            <ul>
              <li>Item 1</li>
              <li>Item 2</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    );

    await expect.element(page.getByText("Paragraph 1")).toBeInTheDocument();
    await expect.element(page.getByText("Paragraph 2")).toBeInTheDocument();
    await expect.element(page.getByText("Item 1")).toBeInTheDocument();
    await expect.element(page.getByText("Item 2")).toBeInTheDocument();
  });
});
