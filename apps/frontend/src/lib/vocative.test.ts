import { describe, expect, it } from "vitest"

import { czechVocative } from "@/lib/vocative"

describe("czechVocative", () => {
  it.each([
    ["Lenka", "Lenko"],
    ["Jana", "Jano"],
    ["Honza", "Honzo"],
    ["Lucie", "Lucie"],
    ["Dagmar", "Dagmar"],
    ["Ester", "Ester"],
    ["Petr", "Petře"],
    ["Igor", "Igore"],
    ["Marek", "Marku"],
    ["Zdeněk", "Zdeňku"],
    ["Luděk", "Luďku"],
    ["Patrik", "Patriku"],
    ["Vojtěch", "Vojtěchu"],
    ["Pavel", "Pavle"],
    ["Karel", "Karle"],
    ["Daniel", "Danieli"],
    ["Michal", "Michale"],
    ["Tomáš", "Tomáši"],
    ["Ondřej", "Ondřeji"],
    ["Alex", "Alexi"],
    ["Vavřinec", "Vavřinče"],
    ["Martin", "Martine"],
    ["Jakub", "Jakube"],
    ["Jiří", "Jiří"],
    ["Ivo", "Ivo"],
    ["René", "René"],
    ["Michael", "Michaeli"],
    ["Matěj", "Matěji"],
    ["František", "Františku"],
    ["Přemysl", "Přemysle"],
    ["Eliška", "Eliško"],
    ["Miriam", "Miriam"],
    ["Nikol", "Nikol"],
    ["Carmen", "Carmen"],
    ["Isabel", "Isabel"],
    ["Ráchel", "Ráchel"],
    ["lenka", "lenko"],
    ["user42", "user42"],
    ["", ""],
  ])("%s → %s", (name, vocative) => {
    expect(czechVocative(name)).toBe(vocative)
  })
})
