import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";

type UnknownLocationsConfirmProps = {
  id: string;
  locations: string[] | undefined;
  disabled: boolean;
};

/** Kryssrutan som låter en okänd ort sparas ändå. Visas bara efter varningen. */
export function UnknownLocationsConfirm({
  id,
  locations,
  disabled,
}: UnknownLocationsConfirmProps) {
  if (!locations || locations.length === 0) return null;
  return (
    <Field orientation="horizontal">
      <Checkbox
        id={id}
        name="allowUnknownLocations"
        value="true"
        disabled={disabled}
      />
      <FieldLabel htmlFor={id}>
        Spara ändå med {locations.join(", ")}
      </FieldLabel>
    </Field>
  );
}
