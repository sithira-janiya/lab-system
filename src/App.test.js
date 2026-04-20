import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders booking heading", async () => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ success: true, data: [] }),
    }),
  );

  render(<App />);
  const heading = await screen.findByText(/book lab tests fast/i);
  expect(heading).toBeInTheDocument();
});
