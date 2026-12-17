import { useState, useEffect } from "react";
import { farmDate } from "@/presentation/formatters";

export function useFarmDate() {
  const [today, setToday] = useState(() => farmDate());
  useEffect(() => {
    const update = () => setToday(farmDate());
    const timer = window.setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  return today;
}
