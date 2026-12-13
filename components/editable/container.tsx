import type React from "react";
import { useApp } from "@/contexts/app";
import { isLayoutFieldType } from "@/lib/form/element-groups";
import type { FormField } from "@/lib/types";
import FormElementRenderer from "../form/element-renderer";
import {
  ElementCommentPin,
  ElementCommentPlacementComposer,
} from "./element-comment-anchor";
import EditableWrapper from "./wrapper";

interface EditableElementContainerProps {
  pageId: string;
  element: FormField;
}

const EditableElementContainer = ({
  pageId,
  element,
}: EditableElementContainerProps) => {
  const {
    selectedElementId,
    setSelectedElementId,
    setRightPanelTab,
    updateElementById,
    commentPlacementActive,
    commentTargetElementId,
    setCommentTargetElementId,
    setCommentPopoverElementId,
    elementCommentsByElementId,
  } = useApp();
  const isSelected = selectedElementId === element.id;
  const hasElementComments =
    (elementCommentsByElementId[element.id]?.length ?? 0) > 0;
  const showCommentComposer =
    commentPlacementActive &&
    commentTargetElementId === element.id &&
    !hasElementComments;

  const handleSelect = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (commentPlacementActive) {
      setCommentTargetElementId(element.id);
      setCommentPopoverElementId(null);
      return;
    }
    setSelectedElementId(element.id);
    setRightPanelTab("properties");
  };

  const commentUi = (
    <>
      {hasElementComments ? <ElementCommentPin elementId={element.id} /> : null}
      {showCommentComposer ? (
        <ElementCommentPlacementComposer
          elementId={element.id}
          onRequestClose={() => {
            setCommentTargetElementId(null);
            setCommentPopoverElementId(null);
          }}
        />
      ) : null}
    </>
  );

  const selectionClass = isSelected
    ? "ring-2 ring-primary/60 bg-primary/5"
    : "hover:bg-muted/20";

  // Layout/display elements render without the input card chrome.
  if (isLayoutFieldType(element.type)) {
    return (
      // Canvas selection is pointer-driven; keyboard users select elements from the sidebar.
      // biome-ignore lint/a11y/noStaticElementInteractions: see above
      // biome-ignore lint/a11y/useKeyWithClickEvents: see above
      <div
        data-focusable-element="true"
        data-element-id={element.id}
        onClick={handleSelect}
        className={`relative overflow-visible scroll-mt-20 w-full h-fit rounded-md transition-colors ${selectionClass}`}
      >
        {commentUi}
        <FormElementRenderer element={element} disabled />
      </div>
    );
  }

  const requiredInputId = `required-checkbox-${element.id}`;

  return (
    // Canvas selection is pointer-driven; keyboard users select elements from the sidebar.
    // biome-ignore lint/a11y/noStaticElementInteractions: see above
    // biome-ignore lint/a11y/useKeyWithClickEvents: see above
    <div
      data-focusable-element="true"
      data-element-id={element.id}
      onClick={handleSelect}
      className={`relative overflow-visible scroll-mt-20 w-full h-fit rounded-lg border border-dotted p-6 flex flex-col transition-colors ${selectionClass}`}
    >
      {commentUi}
      <EditableWrapper>
        <b className="text-md">
          {element.title}{" "}
          {element.required && <span className="text-destructive ml-1">*</span>}
        </b>
      </EditableWrapper>
      {element.description && (
        <EditableWrapper className="mb-2">
          <p className="text-xs text-muted-foreground">{element.description}</p>
        </EditableWrapper>
      )}
      <FormElementRenderer
        element={element}
        disabled
        onOptionCommit={
          "options" in element
            ? (optionIndex, nextValue) =>
                updateElementById(pageId, element.id, (current) =>
                  "options" in current
                    ? {
                        ...current,
                        options: current.options.map((option, index) =>
                          index === optionIndex ? nextValue : option,
                        ),
                      }
                    : current,
                )
            : undefined
        }
      />
      <div className="flex items-center gap-2 text-xs my-3">
        <input
          type="checkbox"
          className="h-3 w-3"
          checked={element.required ?? false}
          id={requiredInputId}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            updateElementById(pageId, element.id, (current) => ({
              ...current,
              required: e.target.checked,
            }));
          }}
        />
        <label
          htmlFor={requiredInputId}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          Required
        </label>
      </div>
    </div>
  );
};

export default EditableElementContainer;
