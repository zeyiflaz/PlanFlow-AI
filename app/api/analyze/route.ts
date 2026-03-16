import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(req: Request) {
  try {
    // weather: Hava durumu bilgisi, userContext: Sosyal notlar
    const { events, userContext, weather } = await req.json();

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ error: "API Anahtarı bulunamadı." }, { status: 500 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-3-flash-preview" });

    // PROMPT: Hava durumu ve finansal verileri analize ekledik
    const prompt = `Sen profesyonel bir stüdyo ve finans asistanısın. 
    Aşağıdaki takvim etkinliklerini, kullanıcının sosyal notlarını ve mevcut hava durumunu analiz et. 
    Lütfen her bir görevi şu formatta yaz: "SS:DD - Görev Adı".
    
    HAVA DURUMU NOTU: Yarın ${weather.temp}°C ve hava durumu kodu: ${weather.code}. Eğer yağmurluysa dış çekimler için uyarı yap.
    TOPLAM KAZANÇ: Takvimdeki işlerin toplam bedeli üzerinden bir değerlendirme yap.
    
    Kullanıcı Notları: ${userContext}
    Takvim: ${JSON.stringify(events)}`;

    const result = await model.generateContent(prompt);
    return NextResponse.json({ text: result.response.text() });
  } catch (error: any) {
    return NextResponse.json({ error: "Analiz hatası." }, { status: 500 });
  }
}