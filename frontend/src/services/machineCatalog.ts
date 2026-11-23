import type {
  MachineCatalogData,
  MachineCatalogItem,
} from "../../../shared/machine-catalog";
import { localJson } from "./customers";

export const listMachineCatalog = (): Promise<MachineCatalogItem[]> =>
  localJson("machine-catalog");

export const saveMachineCatalog = (
  id: string,
  expectedRevision: number,
  data: MachineCatalogData,
): Promise<MachineCatalogItem> =>
  localJson("machine-catalog/" + id, { expectedRevision, data }, "PUT");

export const deleteMachineCatalog = (
  id: string,
): Promise<{ ok: boolean; id: string; code: string }> =>
  localJson("machine-catalog/" + id, undefined, "DELETE");
