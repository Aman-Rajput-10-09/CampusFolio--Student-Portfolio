import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Avatar } from "../components/Avatar";
import { AvatarPicker } from "../components/AvatarPicker";
import { AVATAR_PRESETS, getFallbackAvatar } from "../lib/avatars";

describe("Avatar fallback & picker", () => {
  it("renders a deterministic illustrated avatar when no image is uploaded", () => {
    render(<Avatar name="Priya Sharma" />);
    const img = screen.getByRole("img", { name: /priya sharma profile photo/i });
    expect(img).toHaveAttribute("src", getFallbackAvatar("Priya Sharma"));
    expect(AVATAR_PRESETS.some((p) => p.url === img.getAttribute("src"))).toBe(true);
  });

  it("lets users pick a specific avatar or shuffle randomly", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<AvatarPicker value="/assets/portraits/dev.svg" onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /choose meera avatar/i }));
    expect(onChange).toHaveBeenCalledWith("/assets/portraits/meera.svg");

    await user.click(screen.getByRole("button", { name: /random/i }));
    expect(onChange).toHaveBeenCalledTimes(2);
    const randomPick = onChange.mock.calls[1][0];
    expect(AVATAR_PRESETS.some((p) => p.url === randomPick)).toBe(true);
  });
});
