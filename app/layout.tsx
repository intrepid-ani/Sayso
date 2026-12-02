import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Lora, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";

const fontSans = Plus_Jakarta_Sans({
	subsets: ["latin"],
	variable: "--font-sans",
});

const fontSerif = Lora({
	subsets: ["latin"],
	variable: "--font-serif",
});

const fontMono = IBM_Plex_Mono({
	subsets: ["latin"],
	variable: "--font-mono",
	weight: ["100", "200", "300", "700", "500"],
});
const TITLE = "Sayso AI";
const DESCRIPTION = "Learn languages by speaking";
const BASE_URL = "http://localhost:3000";

export const metadata: Metadata = {
	// metadataBase: new URL(BASE_URL),
	title: TITLE,
	description: DESCRIPTION,
	keywords: "Sayso,codersgyan,Saysoai",
	authors: [
		{
			name: "codersgyan",
			url: BASE_URL,
		},
	],
	creator: "codersgyan",
	openGraph: {
		type: "website",
		locale: "en_US",
		url: BASE_URL,
		title: TITLE,
		description: DESCRIPTION,
		siteName: TITLE,
		images: [
			{
				url: `${BASE_URL}/og.jpg`,
				width: 1200,
				height: 630,
				alt: TITLE,
			},
		],
	},

	twitter: {
		card: "summary_large_image",
		title: TITLE,
		description: DESCRIPTION,
		creator: "@codersgyan",
		images: [`${BASE_URL}/og.jpg`],
	},
	icons: {
		icon: "/favicon.ico",
		shortcut: "/favicon-16x16.png",
		apple: "/apple-touch-icon.png",
	},
	manifest: `${BASE_URL}/site.webmanifest`,
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<body
				className={`${fontSans.variable} ${fontSerif.variable} ${fontMono.variable} antialiased`}
			>
				<ThemeProvider
					attribute="class"
					defaultTheme="system"
					enableSystem
					disableTransitionOnChange
				>
					{children}
				</ThemeProvider>
			</body>
		</html>
	);
}
