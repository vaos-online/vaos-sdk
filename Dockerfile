# Minimal image for running the Python validation helper
FROM python:3.12-slim
WORKDIR /app
COPY python/ ./python
COPY examples ./examples
RUN pip install --no-cache-dir -r python/requirements.txt
ENV VAOS_SCHEMA_URL=https://raw.githubusercontent.com/vaos-online/vaos-scene-contract/main/schemas/scene.schema.json
ENTRYPOINT ["python", "python/python_validate_scene.py"]
CMD ["examples/retail-queue.json"]
