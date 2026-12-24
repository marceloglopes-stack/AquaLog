const FIELD_NORMAL_CLASS =
  'border-light-outline-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary';

const FIELD_ERROR_CLASS =
  'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error';

export function getFieldBorderClass(invalid: boolean): string {
  return invalid ? FIELD_ERROR_CLASS : FIELD_NORMAL_CLASS;
}
