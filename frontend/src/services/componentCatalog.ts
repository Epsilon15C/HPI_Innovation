import type {
  HydraulicComponent,
  HydraulicComponentData,
} from "../../../shared/component-catalog";
import { localJson } from "./customers";

export const listComponentCatalog = (): Promise<HydraulicComponent[]> =>
  localJson("component-catalog");

export const saveComponentCatalog = (
  id: string,
  expectedRevision: number,
  data: HydraulicComponentData,
): Promise<HydraulicComponent> =>
  localJson("component-catalog/" + id, { expectedRevision, data }, "PUT");
