import i18n from "@/i18n";

export function formatCoinBalance(num: number): string {
    const locale = i18n.language || "en";
    if (num < 10000) {
        return num.toLocaleString(locale);
    }
    return new Intl.NumberFormat(locale, {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(num);
}