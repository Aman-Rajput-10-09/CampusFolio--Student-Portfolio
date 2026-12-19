import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "../components/Pagination";

describe("Pagination component", () => {
  it("renders item range and page buttons and switches pages", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Pagination page={1} pageSize={10} totalItems={35} onPageChange={onChange} />);

    expect(screen.getByText(/1–10/)).toBeInTheDocument();
    expect(screen.getByText("35")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "2" }));
    expect(onChange).toHaveBeenCalledWith(2);

    await user.click(screen.getByRole("button", { name: /next/i }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("supports cursor/hasMore pagination with custom labels", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Pagination
        page={2}
        hasMore={false}
        prevLabel="Newer"
        nextLabel="Older"
        onPageChange={onChange}
      />
    );

    expect(screen.getByRole("button", { name: /older/i })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: /newer/i }));
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it("hides itself when total items fit on a single page", () => {
    const { container } = render(
      <Pagination page={1} pageSize={12} totalItems={5} onPageChange={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });
});
