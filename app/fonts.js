import localFont from "next/font/local";

export const poppins = localFont({
    src: [{ path: "../public/fonts/poppins-latin-600-normal.woff2", weight: "600", style: "normal" }],
    variable: "--font-poppins",
    display: "swap",
});

export const firaSans = localFont({
    src: [
        { path: "../public/fonts/fira-sans-latin-400-normal.woff2", weight: "400", style: "normal" },
        { path: "../public/fonts/fira-sans-latin-700-normal.woff2", weight: "700", style: "normal" },
    ],
    variable: "--font-fira-sans",
    display: "swap",
});

export const roboto = localFont({
    src: [
        { path: "../public/fonts/roboto-latin-400-normal.woff2", weight: "400", style: "normal" },
        { path: "../public/fonts/roboto-latin-500-normal.woff2", weight: "500", style: "normal" },
        { path: "../public/fonts/roboto-latin-700-normal.woff2", weight: "700", style: "normal" },
    ],
    variable: "--font-roboto",
    display: "swap",
});

export const playfair = localFont({
    src: [
        { path: "../public/fonts/playfair-display-latin-400-normal.woff2", weight: "400", style: "normal" },
        { path: "../public/fonts/playfair-display-latin-700-normal.woff2", weight: "700", style: "normal" },
    ],
    variable: "--font-playfair",
    display: "swap",
});