export const VIEWER_TOOL_GROUPS = [
  {
    label: "Navigate",
    tools: [
      ["Select", "Window / level"], ["Pan", "Pan"], ["Zoom", "Zoom"],
      ["StackScroll", "Scroll slices"], ["PlanarRotate", "Rotate image"],
      ["WindowLevelRegion", "Region W/L"], ["Magnify", "Magnify"],
    ],
  },
  {
    label: "Measure & annotate",
    tools: [
      ["Length", "Length"], ["Height", "Height"], ["Bidirectional", "Bidirectional"],
      ["Angle", "Angle"], ["CobbAngle", "Cobb angle"], ["RectangleROI", "Rectangle ROI"],
      ["EllipticalROI", "Ellipse ROI"], ["CircleROI", "Circle ROI"],
      ["PlanarFreehandROI", "Freehand ROI"], ["SplineROI", "Spline ROI"],
      ["LivewireContour", "Livewire contour"], ["Probe", "Probe"],
      ["DragProbe", "Drag probe"], ["ArrowAnnotate", "Arrow note"],
      ["KeyImage", "Key image"],
    ],
  },
  {
    label: "Edit lesion mask",
    tools: [
      ["Brush", "Brush 2D"], ["SphereBrush", "Brush 3D"], ["Eraser", "Erase 2D"], ["SphereEraser", "Erase 3D"],
      ["Thresh", "Threshold brush"], ["RectangleScissors", "Rectangle fill"],
      ["CircleScissors", "Circle fill"], ["SphereScissors", "Sphere fill"],
      ["RectangleROIThreshold", "Threshold ROI"], ["PaintFill", "Connected fill"],
    ],
  },
] as const;

export type ViewerTool = (typeof VIEWER_TOOL_GROUPS)[number]["tools"][number][0] | "Compare" | "Measure";

export const MASK_EDIT_TOOLS = new Set<ViewerTool>([
  "Brush", "SphereBrush", "Eraser", "SphereEraser", "Thresh", "RectangleScissors", "CircleScissors",
  "SphereScissors", "RectangleROIThreshold", "PaintFill",
]);

export const ANNOTATION_TOOLS = new Set<ViewerTool>([
  "Length", "Height", "Bidirectional", "Angle", "CobbAngle", "RectangleROI",
  "EllipticalROI", "CircleROI", "PlanarFreehandROI", "SplineROI", "LivewireContour",
  "Probe", "DragProbe", "ArrowAnnotate", "KeyImage",
]);
