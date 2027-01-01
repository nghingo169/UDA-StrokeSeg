import { forwardRef, type ReactNode } from "react";
import {
  Virtuoso,
  type Components,
  type ItemProps,
  type ListProps,
} from "react-virtuoso";
import type { Study } from "./model";

type PatientGroup = [string, Study[]];

type VirtualizedPatientGroupsProps = {
  groups: PatientGroup[];
  renderGroup: (group: PatientGroup) => ReactNode;
  scrollParent?: HTMLElement;
};

const PatientGroupList = forwardRef<HTMLDivElement, Omit<ListProps, "ref">>(
  ({ children, style, "data-testid": testId }, ref) => (
    <div
      ref={ref}
      className="ph-study-groups-list"
      data-testid={testId}
      style={style}
    >
      {children}
    </div>
  ),
);

function PatientGroupItem({
  children,
  item: _item,
  style,
  ...attributes
}: ItemProps<PatientGroup>) {
  return (
    <div
      {...attributes}
      className="ph-study-group"
      data-virtual-index={attributes["data-index"]}
      style={style}
    >
      {children}
    </div>
  );
}

const patientGroupComponents: Components<PatientGroup> = {
  Item: PatientGroupItem,
  List: PatientGroupList,
};

export function VirtualizedPatientGroups({
  groups,
  renderGroup,
  scrollParent,
}: VirtualizedPatientGroupsProps) {
  return (
    <Virtuoso<PatientGroup>
      data={groups}
      computeItemKey={(_, group) => group[0]}
      customScrollParent={scrollParent}
      useWindowScroll={!scrollParent}
      components={patientGroupComponents}
      itemContent={(_, group) => renderGroup(group)}
    />
  );
}
