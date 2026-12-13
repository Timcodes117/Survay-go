import type React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { DraftInput } from "@/components/form/draft-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ChoiceField, FormField } from "@/lib/types";

interface FormElementRendererProps {
  element: FormField;
  value?: unknown;
  onChange?: (value: unknown) => void;
  disabled?: boolean;
  /**
   * Editor only: when set, radio/checkbox option labels become inline inputs
   * that commit on blur. Keeps this renderer free of editor state so the
   * public form page can reuse it.
   */
  onOptionCommit?: (optionIndex: number, nextValue: string) => void;
  /**
   * "soft" draws filled, borderless fields and full-width choice rows, as on
   * the public form. Defaults to the outlined look used in the editor.
   */
  appearance?: "outlined" | "soft";
}

const asString = (value: unknown) => (typeof value === "string" ? value : "");

function ChoiceOptions({
  element,
  value,
  disabled,
  onChange,
  onOptionCommit,
  soft = false,
}: {
  element: Extract<ChoiceField, { type: "radio" | "checkbox" }>;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
  onOptionCommit?: (optionIndex: number, nextValue: string) => void;
  soft?: boolean;
}) {
  const isRadio = element.type === "radio";
  const selectedValues = Array.isArray(value) ? value : [];

  if (soft && !onOptionCommit) {
    return (
      <div className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
        {element.options.map((option, index) => {
          const inputId = `${element.id}-${index}`;
          const checked = isRadio
            ? value === option
            : selectedValues.includes(option);
          return (
            <label
              // biome-ignore lint/suspicious/noArrayIndexKey: options are plain strings and may repeat
              key={index}
              htmlFor={inputId}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-4 py-2.5 text-[15px] transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
                checked
                  ? "bg-foreground/10 font-medium"
                  : "bg-muted hover:bg-foreground/[0.07]"
              } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
            >
              <input
                type={isRadio ? "radio" : "checkbox"}
                id={inputId}
                name={isRadio ? element.id : undefined}
                value={option}
                checked={checked}
                onChange={(e) => {
                  if (isRadio) {
                    onChange(e.target.value);
                  } else if (e.target.checked) {
                    onChange([...selectedValues, option]);
                  } else {
                    onChange(selectedValues.filter((v) => v !== option));
                  }
                }}
                disabled={disabled}
                className="size-4 accent-foreground"
              />
              {option}
            </label>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {element.options.map((option, index) => {
        const inputId = `${element.id}-${index}`;
        return (
          // Options are plain strings and may repeat, so the index is the only stable key.
          // biome-ignore lint/suspicious/noArrayIndexKey: see above
          <div key={index} className="flex items-center space-x-2">
            <input
              type={isRadio ? "radio" : "checkbox"}
              id={inputId}
              name={isRadio ? element.id : undefined}
              value={option}
              checked={
                isRadio ? value === option : selectedValues.includes(option)
              }
              onChange={(e) => {
                if (isRadio) {
                  onChange(e.target.value);
                } else if (e.target.checked) {
                  onChange([...selectedValues, option]);
                } else {
                  onChange(selectedValues.filter((v) => v !== option));
                }
              }}
              disabled={disabled}
              className="h-4 w-4 text-primary"
            />
            {onOptionCommit ? (
              <DraftInput
                aria-label={`Option ${index + 1}`}
                value={option}
                onCommit={(next) => onOptionCommit(index, next)}
              />
            ) : (
              <Label htmlFor={inputId} className="text-sm font-normal">
                {option}
              </Label>
            )}
          </div>
        );
      })}
    </div>
  );
}

function FileSizeHint({ maxSizeMB }: { maxSizeMB?: number }) {
  if (!maxSizeMB || maxSizeMB <= 0) return null;
  return (
    <p className="text-xs text-muted-foreground">
      Maximum file size: {maxSizeMB}MB
    </p>
  );
}

const FormElementRenderer: React.FC<FormElementRendererProps> = ({
  element,
  value,
  onChange,
  disabled = false,
  onOptionCommit,
  appearance = "outlined",
}) => {
  const soft = appearance === "soft";
  const handleChange = (newValue: unknown) => onChange?.(newValue);
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) =>
    handleChange(e.target.files?.[0]);

  const textInputProps = {
    disabled,
    value: asString(value),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      handleChange(e.target.value),
    className: soft
      ? "placeholder:text-muted-foreground min-h-11 border-transparent bg-muted shadow-none text-[15px] md:text-[15px] focus-visible:border-transparent"
      : "placeholder:text-muted-foreground",
  };

  const renderElement = () => {
    switch (element.type) {
      case "text":
        return (
          <Input
            type="text"
            placeholder={element.placeholder}
            {...textInputProps}
          />
        );
      case "email":
        return (
          <Input
            type="email"
            placeholder={element.placeholder}
            {...textInputProps}
          />
        );
      case "password":
        return (
          <Input
            type="password"
            placeholder={element.placeholder}
            {...textInputProps}
          />
        );
      case "phone":
        return (
          <Input
            type="tel"
            placeholder={element.placeholder}
            {...textInputProps}
          />
        );
      case "url":
        return (
          <Input
            type="url"
            placeholder={element.placeholder}
            {...textInputProps}
          />
        );
      case "date":
        return <Input type="date" {...textInputProps} />;
      case "time":
        return <Input type="time" {...textInputProps} />;
      case "number":
        return (
          <Input
            type="number"
            placeholder={element.placeholder}
            {...textInputProps}
            value={
              typeof value === "number" || typeof value === "string"
                ? value
                : ""
            }
            min={element.min}
            max={element.max}
            step={element.step}
          />
        );
      case "textarea":
        return (
          <Textarea placeholder={element.placeholder} {...textInputProps} />
        );
      case "address":
        return (
          <Textarea
            placeholder={element.placeholder || "Enter address"}
            {...textInputProps}
          />
        );

      case "radio":
      case "checkbox":
        return (
          <ChoiceOptions
            element={element}
            value={value}
            disabled={disabled}
            onChange={handleChange}
            onOptionCommit={onOptionCommit}
            soft={soft}
          />
        );
      case "select": {
        // Radix Select throws on empty-string item values.
        const options = element.options.filter((option) => option !== "");
        return (
          <Select
            value={asString(value)}
            onValueChange={handleChange}
            disabled={disabled}
          >
            <SelectTrigger
              className={
                soft
                  ? "w-full min-h-11 border-transparent bg-muted shadow-none text-[15px] data-[placeholder]:text-muted-foreground"
                  : "placeholder:text-muted-foreground"
              }
            >
              <SelectValue
                placeholder={element.placeholder || "Select an option"}
              />
            </SelectTrigger>
            <SelectContent>
              {Array.from(new Set(options)).map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }

      case "file":
      case "image":
        return (
          <div className="space-y-2">
            <Input
              type="file"
              className={
                soft
                  ? "h-auto min-h-14 cursor-pointer border-transparent bg-muted py-3 shadow-none file:mr-3 file:rounded-md file:bg-background file:px-3 file:py-1.5 file:shadow-sm"
                  : undefined
              }
              disabled={disabled}
              accept={
                element.accept?.join(",") ||
                (element.type === "image" ? "image/*" : undefined)
              }
              onChange={handleFile}
            />
            <FileSizeHint maxSizeMB={element.maxSizeMB} />
          </div>
        );
      case "signature":
        return (
          <Input
            type="file"
            disabled={disabled}
            accept="image/*"
            onChange={handleFile}
          />
        );

      case "heading": {
        const level =
          element.level && element.level >= 1 && element.level <= 6
            ? element.level
            : 2;
        const HeadingTag = `h${level}` as React.ElementType;
        return (
          <HeadingTag className="text-lg font-semibold">
            {element.label || "Untitled Heading"}
          </HeadingTag>
        );
      }
      case "description":
        return (
          <p className="text-sm text-muted-foreground">
            {element.text || "No description provided"}
          </p>
        );
      case "markdown":
        return (
          <div className="text-sm leading-6 text-foreground [&_a]:text-primary [&_a]:underline [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_li]:ml-4 [&_ol]:list-decimal [&_p]:text-muted-foreground [&_ul]:list-disc">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {element.content || "No content provided"}
            </ReactMarkdown>
          </div>
        );
      case "headingDescriptionGroup":
        return (
          <div
            className="flex flex-col"
            style={{ rowGap: `${Math.max(0, element.gapY ?? 8)}px` }}
          >
            <h2 className="text-lg font-semibold">
              {element.heading || element.label || "Untitled Heading"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {element.text || "No description provided"}
            </p>
          </div>
        );
      case "divider":
        return <hr className="border-t border-muted-foreground/25" />;
      case "media":
        if (!element.url) return null;
        if (element.mediaType === "video") {
          return (
            // biome-ignore lint/a11y/useMediaCaption: user-supplied video; captions are not configurable yet.
            <video
              src={element.url}
              controls
              className="max-w-full h-auto rounded-lg"
            />
          );
        }
        return (
          <div
            className={element.imageWidth === "fixed" ? "w-[320px]" : "w-full"}
          >
            {/* biome-ignore lint/performance/noImgElement: arbitrary user URLs; next/image would need every host allow-listed. */}
            <img
              src={element.url}
              alt={element.label || "Media"}
              className={`w-full ${element.imageFit === "contain" ? "object-contain bg-muted/20" : "object-cover"}`}
              style={{
                height: element.imageHeightPx ?? 240,
                borderRadius: element.imageBorderRadiusPx ?? 8,
              }}
            />
          </div>
        );
      case "pageBreak":
        return (
          <div className="flex items-center justify-center py-8">
            <div className="flex-1 border-t border-muted-foreground/25" />
            <span className="px-4 text-xs text-muted-foreground">
              Page Break
            </span>
            <div className="flex-1 border-t border-muted-foreground/25" />
          </div>
        );
      default: {
        const unknownType: never = element;
        void unknownType;
        return (
          <Input type="text" disabled placeholder="Unknown element type" />
        );
      }
    }
  };

  return (
    <div className="space-y-2">
      {renderElement()}
      {element.helpText && (
        <p className="text-xs text-muted-foreground">{element.helpText}</p>
      )}
    </div>
  );
};

export default FormElementRenderer;
