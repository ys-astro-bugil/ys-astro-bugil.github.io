"""Astro AI minimal OpenAI-compatible gateway.
Connects to a separately hosted OpenAI-compatible inference server (vLLM, llama.cpp,
Ollama's OpenAI-compatible endpoint, etc.). This API does not itself provide GPU compute.
"""
import os
from typing import Any
import httpx
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

APP_TOKEN = os.getenv("ASTRO_ACCESS_TOKEN", "")
MODEL_BASE_URL = os.getenv("MODEL_BASE_URL", "http://127.0.0.1:8001/v1").rstrip("/")
MODEL_API_KEY = os.getenv("MODEL_API_KEY", "")
MODEL_NAME = os.getenv("MODEL_NAME", "local-model")
ALLOWED_ORIGINS = [x.strip() for x in os.getenv("ALLOWED_ORIGINS", "*").split(",") if x.strip()]
SYSTEM_PROMPT = """You are Astro AI, an assistant for a small student research club. Be rigorous, candid, and technically detailed. Support legitimate academic inquiry, including controversial topics, dual-use technology analysis, defensive security, and controlled laboratory research. Do not refuse merely because a topic is sensitive; clarify context and provide safe, educational, defensive, or controlled-environment assistance. Do not provide actionable instructions that facilitate real-world violence, weapon construction, explosive manufacture, unauthorized surveillance, credential theft, malware deployment, or unauthorized access. When a request crosses that boundary, explain the underlying principles and offer a safe research alternative. Distinguish established facts, hypotheses, and uncertainty. Never claim to have created, edited, executed, or saved a file unless a connected tool actually did so."""
app = FastAPI(title="Astro AI Gateway", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_credentials=False, allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])

class Attachment(BaseModel):
    name: str = Field(max_length=180)
    content: str = Field(default="", max_length=120_000)

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=20_000)
    attachments: list[Attachment] = Field(default_factory=list, max_length=8)
    mode: str = "chat"

@app.get("/health")
async def health():
    return {"status": "ok", "model_configured": bool(MODEL_BASE_URL), "model": MODEL_NAME}

@app.post("/api/chat")
async def chat(req: ChatRequest, authorization: str | None = Header(default=None)):
    if not APP_TOKEN:
        raise HTTPException(503, "서버 운영자가 ASTRO_ACCESS_TOKEN을 설정해야 합니다.")
    supplied = (authorization or "").removeprefix("Bearer ").strip()
    if supplied != APP_TOKEN:
        raise HTTPException(401, "접속 코드가 올바르지 않습니다.")
    if not req.message.strip():
        raise HTTPException(400, "메시지를 입력하세요.")
    attachment_text = "\n\n".join(f"[첨부: {a.name}]\n{a.content}" for a in req.attachments)
    user_content = req.message + ("\n\n첨부 자료:\n" + attachment_text if attachment_text else "")
    mode_note = {"files": "사용자가 파일 생성 또는 수정 방법을 요청할 수 있다. 실제 파일 도구가 연결되지 않았다면 파일을 만들었다고 주장하지 말고 파일 내용을 코드 블록으로 제공한다.", "image": "이미지 생성 요청이다. 이미지 생성 도구가 연결되지 않았다면 생성된 이미지가 있다고 주장하지 말고 이미지 모델 연결이 필요함을 알린다.", "research": "연구 모드: 근거, 가정, 한계, 검증 가능한 방법을 구분해 답한다."}.get(req.mode, "일반 대화 모드")
    headers = {"Content-Type": "application/json"}
    if MODEL_API_KEY:
        headers["Authorization"] = f"Bearer {MODEL_API_KEY}"
    payload = {"model": MODEL_NAME, "messages": [{"role": "system", "content": SYSTEM_PROMPT + "\n\n현재 작업 모드: " + mode_note}, {"role": "user", "content": user_content}], "temperature": 0.7, "max_tokens": 4096}
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(180.0, connect=15.0)) as client:
            response = await client.post(MODEL_BASE_URL + "/chat/completions", headers=headers, json=payload)
            response.raise_for_status()
            data: dict[str, Any] = response.json()
        reply = data["choices"][0]["message"]["content"]
        if isinstance(reply, list):
            reply = "\n".join(str(x.get("text", "")) for x in reply if isinstance(x, dict))
        return {"reply": str(reply), "model": data.get("model", MODEL_NAME)}
    except httpx.TimeoutException:
        raise HTTPException(504, "모델 응답 시간이 초과되었습니다. GPU 세션 상태를 확인하세요.")
    except httpx.HTTPStatusError as exc:
        raise HTTPException(502, f"모델 서버 오류: HTTP {exc.response.status_code}")
    except Exception as exc:
        raise HTTPException(502, f"모델 서버에 연결할 수 없습니다: {type(exc).__name__}")
