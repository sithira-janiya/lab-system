import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";

const mockTest = {
  _id: "t1",
  name: "Complete Blood Count",
  category: "Blood",
  description: "Basic blood panel",
  price: 1500,
};

beforeEach(() => {
  localStorage.clear();

  global.fetch = jest.fn(async (url, options = {}) => {
    const method = options.method || "GET";

    if (String(url).includes("/api/tests") && method === "GET") {
      return {
        json: async () => ({ success: true, data: [mockTest] }),
      };
    }

    if (String(url).includes("/api/patient/login") && method === "POST") {
      return {
        json: async () => ({
          success: true,
          token: "patient-token",
          patient: {
            id: "p1",
            name: "Test Patient",
            email: "patient@example.com",
            phone: "+94771234567",
          },
        }),
      };
    }

    if (String(url).includes("/api/patient/bookings") && method === "GET") {
      return {
        json: async () => ({
          success: true,
          data: [],
          pagination: { page: 1, limit: 5, total: 0, totalPages: 1 },
        }),
      };
    }

    if (
      String(url).includes("/api/bookings/") &&
      String(url).includes("/payment")
    ) {
      return {
        json: async () => ({
          success: true,
          data: { id: "b1", status: "Confirmed" },
        }),
      };
    }

    if (String(url).includes("/api/bookings") && method === "POST") {
      return {
        json: async () => ({
          success: true,
          data: {
            _id: "b1",
            patientName: "Test Patient",
            testName: "Complete Blood Count",
            amount: 1500,
            preferredDate: "2030-01-01",
            paymentStatus: "Pending",
          },
        }),
      };
    }

    return {
      json: async () => ({ success: true, data: [] }),
    };
  });
});

afterEach(() => {
  jest.resetAllMocks();
});

test("completes patient booking and payment flow", async () => {
  render(<App />);

  fireEvent.click(
    (await screen.findAllByRole("button", { name: /patient login/i }))[0],
  );

  fireEvent.change(screen.getByLabelText(/email/i), {
    target: { value: "patient@example.com" },
  });
  fireEvent.change(screen.getByLabelText(/password/i), {
    target: { value: "password123" },
  });

  fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

  await screen.findByText(/welcome, test patient/i);
  fireEvent.click(screen.getByText(/complete blood count/i));

  fireEvent.change(screen.getByLabelText(/preferred date/i), {
    target: { value: "2030-01-01" },
  });

  fireEvent.click(screen.getByRole("button", { name: /^book test$/i }));

  await screen.findByText(/payment gateway/i);
  fireEvent.click(screen.getByRole("button", { name: /pay lkr/i }));

  await waitFor(() => {
    expect(
      screen.getByText(/payment completed and booking confirmed/i),
    ).toBeInTheDocument();
  });
});
