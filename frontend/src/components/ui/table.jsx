import { cn } from "@/lib/utils"

function Table({ className, "aria-label": ariaLabel = "Data table", ...props }) {
  return (
    <div
      data-slot="table-container"
      tabIndex={0}
      role="region"
      aria-label={ariaLabel}
      className="relative w-full max-w-full overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900/15"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b [&_tr]:border-neutral-200", className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  )
}

function TableRow({ className, ...props }) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b border-neutral-100 transition-colors hover:bg-neutral-50/80 data-[state=selected]:bg-neutral-50",
        className
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2.5 text-left align-middle text-[11px] font-medium uppercase tracking-wider text-neutral-500 whitespace-nowrap sm:px-3",
        className
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }) {
  return (
    <td
      data-slot="table-cell"
      className={cn("px-2.5 py-2.5 align-middle text-sm text-neutral-800 sm:px-3 sm:py-3", className)}
      {...props}
    />
  )
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell }
