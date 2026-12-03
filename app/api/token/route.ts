import { AuthToken, GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function GET() {
	const expireTime = new Date(Date.now() + 30 * 60 * 1000).toISOString();

	const client = new GoogleGenAI({
		apiKey: process.env.GEMINI_API_KEY,
		httpOptions: { apiVersion: "v1beta" },
	});
	const token = await client.authTokens.create({
		config: {
			uses: 1, // The default
			expireTime: expireTime, // Default is 30 mins
			newSessionExpireTime: new Date(
				Date.now() + 1 * 60 * 1000,
			).toISOString(), // Default 1 minute in the future
		},
	});

	return NextResponse.json(
		{
			token,
			message: "Token generated successfully.",
			success: true,
		},
		{ status: 200 },
	);
}
