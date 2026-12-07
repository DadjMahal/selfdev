"use client";

import * as React from "react";
import { registry, type Registry } from "@/lib/registry";

const RegistryContext = React.createContext<Registry>(registry);

/**
 * Реєстр для клієнтських компонентів навігації. Типове значення — реєстр із контракту,
 * підстановка іншого потрібна лише тестам (перевірка «новий модуль = новий пункт меню»).
 */
export function RegistryProvider({
  value,
  children,
}: {
  value: Registry;
  children: React.ReactNode;
}) {
  return <RegistryContext.Provider value={value}>{children}</RegistryContext.Provider>;
}

export function useRegistry(): Registry {
  return React.useContext(RegistryContext);
}
