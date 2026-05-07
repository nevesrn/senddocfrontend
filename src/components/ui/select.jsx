import * as React from "react";
import {
  Select as RadixSelect,
  SelectTrigger as RadixSelectTrigger,
  SelectValue as RadixSelectValue,
  SelectContent as RadixSelectContent,
  SelectItem as RadixSelectItem,
} from "@radix-ui/react-select";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const Select = RadixSelect;
const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => (
  <RadixSelectTrigger
    ref={ref}
    className={cn(
      "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
      className
    )}
    {...props}
  >
    {children}
    <ChevronDown className="h-4 w-4 opacity-50" />
  </RadixSelectTrigger>
));
SelectTrigger.displayName = RadixSelectTrigger.displayName;

const SelectValue = RadixSelectValue;
const SelectContent = React.forwardRef(({ className, ...props }, ref) => (
  <RadixSelectContent
    ref={ref}
    className={cn(
      "z-50 min-w-[8rem] overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md animate-in fade-in-80",
      className
    )}
    {...props}
  />
));
SelectContent.displayName = RadixSelectContent.displayName;

const SelectItem = React.forwardRef(({ className, children, ...props }, ref) => (
  <RadixSelectItem
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground",
      className
    )}
    {...props}
  >
    {children}
  </RadixSelectItem>
));
SelectItem.displayName = RadixSelectItem.displayName;

export {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
};

<SelectContent className="absolute z-50 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg w-40">
  <SelectItem value="semanal">Semanal</SelectItem>
  <SelectItem value="mensal">Mensal</SelectItem>
</SelectContent>