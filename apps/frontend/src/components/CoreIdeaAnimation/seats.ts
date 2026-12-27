// The faces of the Figma frames, in seat order (top, then clockwise). Seat 0 is you. `teach` is
// what the person can advise on; what they want to learn is what the next seat teaches, so the
// five problems solve each other in a circle.
export const SEATS = [
  { seed: "jana", role: "roleYou", teach: "excel" },
  { seed: "petr", role: "roleAnalyst", name: "namePetr", teach: "python" },
  { seed: "eva", role: "roleMarketer", name: "nameEva", teach: "copywriting" },
  { seed: "ondrej", role: "roleDesigner", name: "nameOndrej", teach: "figma" },
  { seed: "lucie", role: "roleDeveloper", name: "nameLucie", teach: "sql" },
] as const

export const FACE = "size-full overflow-visible"

export const STEPS = [0, 1, 2, 3] as const
