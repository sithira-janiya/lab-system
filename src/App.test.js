import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the landing page", async () => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve({ success: true, data: [] }),
    }),
  );

  render(<App />);
  expect(await screen.findByText(/lab management system/i)).toBeInTheDocument();
});
