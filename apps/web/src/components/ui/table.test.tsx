import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";

describe("Table", () => {
  it("should render table with children", async () => {
    await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    await expect.element(page.getByText("Content")).toBeInTheDocument();
  });

  it("should apply data-slot attribute to table", async () => {
    await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Test</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const table = page.getByRole("table");
    await expect.element(table).toHaveAttribute("data-slot", "table");
  });

  it("should apply data-slot attribute to table container", async () => {
    const { container } = await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Test</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const tableContainer = container.querySelector('[data-slot="table-container"]');
    expect(tableContainer).toBeInTheDocument();
  });

  it("should render with custom className", async () => {
    await render(
      <Table className="custom-table">
        <TableBody>
          <TableRow>
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const table = page.getByRole("table");
    await expect.element(table).toHaveClass("custom-table");
  });
});

describe("TableHeader", () => {
  it("should render table header", async () => {
    await render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );

    await expect.element(page.getByText("Header")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    const { container } = await render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );

    const thead = container.querySelector('[data-slot="table-header"]');
    expect(thead).toBeInTheDocument();
  });

  it("should render with custom className", async () => {
    const { container } = await render(
      <Table>
        <TableHeader className="custom-header">
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );

    const thead = container.querySelector('[data-slot="table-header"]');
    expect(thead).toHaveClass("custom-header");
  });
});

describe("TableBody", () => {
  it("should render table body", async () => {
    await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Body content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    await expect.element(page.getByText("Body content")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    const { container } = await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const tbody = container.querySelector('[data-slot="table-body"]');
    expect(tbody).toBeInTheDocument();
  });

  it("should render with custom className", async () => {
    const { container } = await render(
      <Table>
        <TableBody className="custom-body">
          <TableRow>
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const tbody = container.querySelector('[data-slot="table-body"]');
    expect(tbody).toHaveClass("custom-body");
  });
});

describe("TableFooter", () => {
  it("should render table footer", async () => {
    await render(
      <Table>
        <TableFooter>
          <TableRow>
            <TableCell>Footer content</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    );

    await expect.element(page.getByText("Footer content")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    const { container } = await render(
      <Table>
        <TableFooter>
          <TableRow>
            <TableCell>Footer</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    );

    const tfoot = container.querySelector('[data-slot="table-footer"]');
    expect(tfoot).toBeInTheDocument();
  });

  it("should render with custom className", async () => {
    const { container } = await render(
      <Table>
        <TableFooter className="custom-footer">
          <TableRow>
            <TableCell>Footer</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    );

    const tfoot = container.querySelector('[data-slot="table-footer"]');
    expect(tfoot).toHaveClass("custom-footer");
  });
});

describe("TableRow", () => {
  it("should render table row", async () => {
    await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Row content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    await expect.element(page.getByText("Row content")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    const { container } = await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const row = container.querySelector('[data-slot="table-row"]');
    expect(row).toBeInTheDocument();
  });

  it("should render with custom className", async () => {
    const { container } = await render(
      <Table>
        <TableBody>
          <TableRow className="custom-row">
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const row = container.querySelector('[data-slot="table-row"]');
    expect(row).toHaveClass("custom-row");
  });

  it("should support data-state attribute for selected state", async () => {
    const { container } = await render(
      <Table>
        <TableBody>
          <TableRow data-state="selected">
            <TableCell>Selected row</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const row = container.querySelector('[data-state="selected"]');
    expect(row).toBeInTheDocument();
  });
});

describe("TableHead", () => {
  it("should render table head cell", async () => {
    await render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Designation</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );

    await expect.element(page.getByText("Designation")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    const { container } = await render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );

    const th = container.querySelector('[data-slot="table-head"]');
    expect(th).toBeInTheDocument();
  });

  it("should render with custom className", async () => {
    const { container } = await render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-right">Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );

    const th = container.querySelector('[data-slot="table-head"]');
    expect(th).toHaveClass("text-right");
  });
});

describe("TableCell", () => {
  it("should render table cell", async () => {
    await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    await expect.element(page.getByText("Cell content")).toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    const { container } = await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const td = container.querySelector('[data-slot="table-cell"]');
    expect(td).toBeInTheDocument();
  });

  it("should render with custom className", async () => {
    const { container } = await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell className="font-bold">Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const td = container.querySelector('[data-slot="table-cell"]');
    expect(td).toHaveClass("font-bold");
  });

  it("should support colSpan attribute", async () => {
    const { container } = await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell colSpan={3}>Spanning cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const td = container.querySelector('[data-slot="table-cell"]');
    expect(td).toHaveAttribute("colspan", "3");
  });
});

describe("TableCaption", () => {
  it("should render table caption", async () => {
    await render(
      <Table>
        <TableCaption>Upcoming close approaches</TableCaption>
        <TableBody>
          <TableRow>
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    await expect
      .element(page.getByText("Upcoming close approaches"))
      .toBeInTheDocument();
  });

  it("should apply data-slot attribute", async () => {
    const { container } = await render(
      <Table>
        <TableCaption>Caption text</TableCaption>
        <TableBody>
          <TableRow>
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const caption = container.querySelector('[data-slot="table-caption"]');
    expect(caption).toBeInTheDocument();
  });

  it("should render with custom className", async () => {
    const { container } = await render(
      <Table>
        <TableCaption className="text-lg">Caption</TableCaption>
        <TableBody>
          <TableRow>
            <TableCell>Content</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const caption = container.querySelector('[data-slot="table-caption"]');
    expect(caption).toHaveClass("text-lg");
  });
});

describe("Table composition", () => {
  it("should render complete table with all components", async () => {
    await render(
      <Table>
        <TableCaption>Asteroid tracking data</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Designation</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Distance</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>99942 Apophis</TableCell>
            <TableCell>2029-04-13</TableCell>
            <TableCell>31,600 km</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>101955 Bennu</TableCell>
            <TableCell>2135-09-25</TableCell>
            <TableCell>7.5 LD</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell>2</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    );

    await expect
      .element(page.getByText("Asteroid tracking data"))
      .toBeInTheDocument();
    await expect.element(page.getByText("Designation")).toBeInTheDocument();
    await expect.element(page.getByText("Date")).toBeInTheDocument();
    await expect.element(page.getByText("Distance")).toBeInTheDocument();
    await expect.element(page.getByText("99942 Apophis")).toBeInTheDocument();
    await expect.element(page.getByText("2029-04-13")).toBeInTheDocument();
    await expect.element(page.getByText("31,600 km")).toBeInTheDocument();
    await expect.element(page.getByText("101955 Bennu")).toBeInTheDocument();
    await expect.element(page.getByText("2135-09-25")).toBeInTheDocument();
    await expect.element(page.getByText("7.5 LD")).toBeInTheDocument();
    await expect.element(page.getByText("Total")).toBeInTheDocument();
  });

  it("should render table with multiple rows", async () => {
    await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Row 1</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Row 2</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Row 3</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    await expect.element(page.getByText("Row 1")).toBeInTheDocument();
    await expect.element(page.getByText("Row 2")).toBeInTheDocument();
    await expect.element(page.getByText("Row 3")).toBeInTheDocument();
  });

  it("should render table with multiple columns", async () => {
    await render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Col 1</TableHead>
            <TableHead>Col 2</TableHead>
            <TableHead>Col 3</TableHead>
            <TableHead>Col 4</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>A</TableCell>
            <TableCell>B</TableCell>
            <TableCell>C</TableCell>
            <TableCell>D</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    await expect.element(page.getByText("Col 1")).toBeInTheDocument();
    await expect.element(page.getByText("Col 2")).toBeInTheDocument();
    await expect.element(page.getByText("Col 3")).toBeInTheDocument();
    await expect.element(page.getByText("Col 4")).toBeInTheDocument();
    await expect.element(page.getByText("A")).toBeInTheDocument();
    await expect.element(page.getByText("B")).toBeInTheDocument();
    await expect.element(page.getByText("C")).toBeInTheDocument();
    await expect.element(page.getByText("D")).toBeInTheDocument();
  });

  it("should render empty state message", async () => {
    await render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Designation</TableHead>
            <TableHead>Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell colSpan={2} className="text-center">
              No asteroids found
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    await expect
      .element(page.getByText("No asteroids found"))
      .toBeInTheDocument();
    await expect
      .element(page.getByText("No asteroids found"))
      .toHaveClass("text-center");
  });

  it("should support row selection state", async () => {
    const { container } = await render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Unselected row</TableCell>
          </TableRow>
          <TableRow data-state="selected">
            <TableCell>Selected row</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const selectedRow = container.querySelector('[data-state="selected"]');
    expect(selectedRow).toBeInTheDocument();
    expect(selectedRow).toHaveTextContent("Selected row");
  });

  it("should render table with checkboxes", async () => {
    await render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <input type="checkbox" aria-label="Select all" />
            </TableHead>
            <TableHead>Name</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>
              <input type="checkbox" aria-label="Select row" />
            </TableCell>
            <TableCell>Apophis</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );

    const selectAll = page.getByLabelText("Select all");
    const selectRow = page.getByLabelText("Select row");

    await expect.element(selectAll).toBeInTheDocument();
    await expect.element(selectRow).toBeInTheDocument();
    await expect.element(page.getByText("Apophis")).toBeInTheDocument();
  });
});
