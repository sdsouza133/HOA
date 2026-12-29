# Turns a voice into words on our own machine. It has no public address, keeps nothing, and sends nothing anywhere.
FROM python:3.12-slim AS model
RUN pip install --no-cache-dir --index-url https://download.pytorch.org/whl/cpu torch && pip install --no-cache-dir "ctranslate2>=4.6,<5" "transformers>=4.50,<5" sentencepiece accelerate
RUN ct2-transformers-converter --model openai/whisper-large-v3 --output_dir /model --copy_files tokenizer.json preprocessor_config.json --quantization int8 --low_cpu_mem_usage && ls -la /model
FROM python:3.12-slim
RUN pip install --no-cache-dir "faster-whisper>=1.2,<1.3" "ctranslate2>=4.6,<5"
COPY --from=model /model /model
COPY server.py /app/server.py
ENV HF_HUB_OFFLINE=1 PYTHONUNBUFFERED=1
RUN useradd -r words
USER words
CMD ["python","/app/server.py"]
