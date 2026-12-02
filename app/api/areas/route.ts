import { listAreas } from "@/app/services/locations";
import { apiError } from "@/app/utils/api-error";

export async function GET() {
  try {
    return Response.json(await listAreas());
  } catch (error) {
    console.error("Falha ao carregar distritos", error);
    return apiError("LOCATION_READ_FAILED", 500);
  }
}
