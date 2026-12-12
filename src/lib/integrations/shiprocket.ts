export function isShiprocketConfigured(): boolean {
  return Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);
}

export function getShiprocketConfigStatus() {
  return {
    configured: isShiprocketConfigured(),
    hasEmail: Boolean(process.env.SHIPROCKET_EMAIL),
    hasPassword: Boolean(process.env.SHIPROCKET_PASSWORD),
    pickupLocation: process.env.SHIPROCKET_PICKUP_LOCATION || "Bareta",
  };
}

async function getShiprocketToken(): Promise<string> {
  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;
  if (!email || !password) {
    throw new Error("SHIPROCKET_NOT_CONFIGURED");
  }

  const res = await fetch("https://apiv2.shiprocket.in/v1/external/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    throw new Error(`Shiprocket auth failed: ${res.status}`);
  }
  const data = (await res.json()) as { token: string };
  return data.token;
}

export async function fetchShiprocketTracking(awbCode: string): Promise<{
  live: boolean;
  courierName?: string;
  currentStatus?: string;
  trackingUrl?: string;
  scans?: { date: string; activity: string; location: string }[];
  message?: string;
}> {
  if (!isShiprocketConfigured()) {
    return {
      live: false,
      message:
        "Shiprocket credentials are not configured yet. Showing store-recorded shipment updates.",
    };
  }

  try {
    const token = await getShiprocketToken();
    const res = await fetch(
      `https://apiv2.shiprocket.in/v1/external/courier/track/awb/${encodeURIComponent(awbCode)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!res.ok) {
      return { live: false, message: `Shiprocket tracking returned status ${res.status}` };
    }
    const payload = (await res.json()) as {
      tracking_data?: {
        track_url?: string;
        shipment_track?: { courier_name?: string; current_status?: string }[];
        shipment_track_activities?: { date: string; activity: string; location: string }[];
      };
    };
    const track = payload.tracking_data;
    return {
      live: true,
      courierName: track?.shipment_track?.[0]?.courier_name,
      currentStatus: track?.shipment_track?.[0]?.current_status,
      trackingUrl: track?.track_url,
      scans: track?.shipment_track_activities || [],
    };
  } catch (err) {
    return {
      live: false,
      message: err instanceof Error ? err.message : "Unable to reach Shiprocket API",
    };
  }
}
