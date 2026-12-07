self.onmessage = async (event: MessageEvent<string>) => {
  try {
    const buffer = await fetch(event.data).then((response) => response.arrayBuffer());
    self.postMessage(buffer, { transfer: [buffer] });
  } catch {
    self.postMessage(null);
  }
};
