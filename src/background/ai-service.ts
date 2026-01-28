import { AIConfig } from "../shared/types";

export class AIService {
  private config: AIConfig;

  constructor(config: AIConfig) {
    this.config = config;
  }

  private isVolcEngine(): boolean {
    return this.config.provider === "volcengine" ||
           this.config.provider === "volcengine-1.8" ||
           this.config.provider === "volcengine-1.6-flash" ||
           this.config.baseUrl.includes("volces.com");
  }

  async extractJDFromImage(imageData: string, prompt: string): Promise<any> {
    console.log("AIService.extractJDFromImage called");
    if (this.isVolcEngine()) {
      return this.volcEngineExtractJDFromImage(imageData, prompt);
    }
    return this.openAIExtractJDFromImage(imageData, prompt);
  }

  private async volcEngineExtractJDFromImage(imageData: string, prompt: string): Promise<any> {
    console.log("volcEngineExtractJDFromImage called");
    try {
      const requestBody = {
        model: this.config.model,
        input: [{
          role: "user",
          content: [{
            type: "input_image",
            image_url: imageData,
          }, {
            type: "input_text",
            text: prompt,
          }],
        }],
        thinking: { type: "disabled" },
      };

      console.log("Sending request to VolcEngine API...");
      console.log("Request URL:", this.config.baseUrl + "/responses");
      console.log("Request body:", JSON.stringify(requestBody));

      let response: Response;
      try {
        response = await fetch(this.config.baseUrl + "/responses", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + this.config.apiKey,
          },
          body: JSON.stringify(requestBody),
        });
        console.log("Response received, status:", response.status);
      } catch (fetchError) {
        console.error("Fetch error:", fetchError);
        throw fetchError;
      }

      if (!response.ok) {
        const error = await response.text();
        console.error("API error response:", error);
        throw new Error("VolcEngine Vision API error: " + response.status + " - " + error);
      }

      console.log("Parsing response JSON...");
      const data = await response.json();
      console.log("VolcEngine response:", JSON.stringify(data));

      if (!Array.isArray(data.output) || data.output.length === 0) {
        console.error("Invalid response structure: no output array");
        throw new Error("无法解析火山引擎 Vision 的响应");
      }

      const outputItem = data.output[data.output.length > 1 ? 1 : 0];
      console.log("Output item:", JSON.stringify(outputItem));

      if (!outputItem?.content || !Array.isArray(outputItem.content) || outputItem.content.length === 0 || !outputItem.content[0]?.text) {
        console.error("Invalid content structure");
        throw new Error("无法解析火山引擎 Vision 的响应");
      }

      const rawText = outputItem.content[0].text;
      console.log("Raw text from AI:", rawText);

      // AI返回的是纯文本，提取【岗位信息】部分
      const jobInfoText = this.extractJobInfoFromText(rawText);
      console.log("Extracted job info text:", jobInfoText);

      // 构建返回对象
      const result = {
        jobTitle: "未知岗位",
        companyName: "未知公司",
        jobInfo: jobInfoText,
        salary: "薪资面议",
        location: "未知地点",
        url: "",
      };

      console.log("Final result:", result);
      return result;
    } catch (error) {
      console.error("VolcEngine Vision error:", error);
      throw error;
    }
  }

  // 从AI返回的文本中提取【岗位信息】部分
  private extractJobInfoFromText(text: string): string {
    // 查找【岗位信息】标记
    const marker = "【岗位信息】";
    const markerIndex = text.indexOf(marker);

    if (markerIndex === -1) {
      // 如果没有标记，返回全部文本
      return text.trim();
    }

    // 提取标记后面的内容
    const jobInfo = text.substring(markerIndex + marker.length).trim();

    // 如果内容为空，返回全部文本
    if (jobInfo === "") {
      return text.trim();
    }

    return jobInfo;
  }

  private async openAIExtractJDFromImage(imageData: string, prompt: string): Promise<any> {
    console.log("openAIExtractJDFromImage called");
    try {
      const response = await fetch(this.config.baseUrl + "/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + this.config.apiKey,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages: [{
            role: "user",
            content: [{
              type: "image_url",
              image_url: { url: imageData },
            }, {
              type: "text",
              text: prompt,
            }],
          }],
          response_format: { type: "json_object" },
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error("AI Vision API error: " + response.status + " - " + error);
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content || "{}";
      return JSON.parse(content);
    } catch (error) {
      console.error("AI Vision error:", error);
      throw error;
    }
  }

  async chatCompletion(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    temperature = 0.7,
    maxTokens = 2000
  ): Promise<string> {
    if (this.isVolcEngine()) {
      return this.volcEngineChatCompletion(messages, temperature, maxTokens);
    }
    return this.openAIChatCompletion(messages, temperature, maxTokens);
  }

  async chatCompletionStream(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    onChunk: (chunk: string) => void,
    temperature = 0.7,
    maxTokens = 2000
  ): Promise<string> {
    if (this.isVolcEngine()) {
      return this.volcEngineChatCompletionStream(messages, onChunk, temperature, maxTokens);
    }
    return this.openAIChatCompletionStream(messages, onChunk, temperature, maxTokens);
  }

  private async openAIChatCompletion(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    temperature = 0.7,
    maxTokens = 2000
  ): Promise<string> {
    try {
      const response = await fetch(this.config.baseUrl + "/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + this.config.apiKey,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error("AI API error: " + response.status + " - " + error);
      }

      const data = await response.json();
      return data.choices[0]?.message?.content || "";
    } catch (error) {
      console.error("AI error:", error);
      throw error;
    }
  }

  private async openAIChatCompletionStream(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    onChunk: (chunk: string) => void,
    temperature = 0.7,
    maxTokens = 2000
  ): Promise<string> {
    try {
      const response = await fetch(this.config.baseUrl + "/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + this.config.apiKey,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          temperature,
          max_tokens: maxTokens,
          stream: true,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error("AI API error: " + response.status + " - " + error);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body not readable");
      }

      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") continue;
            try {
              const json = JSON.parse(data);
              const content = json.choices?.[0]?.delta?.content;
              if (content) {
                fullText += content;
                onChunk(content);
              }
            } catch (e) {}
          }
        }
      }
      return fullText;
    } catch (error) {
      console.error("AI streaming error:", error);
      throw error;
    }
  }

  private async volcEngineChatCompletion(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    temperature = 0.7,
    maxTokens = 2000
  ): Promise<string> {
    try {
      const input = messages.map(msg => ({
        role: msg.role,
        content: [{ type: "input_text", text: msg.content }],
      }));

      const requestBody = {
        model: this.config.model,
        input,
        thinking: { type: "disabled" },
      };

      console.log("VolcEngine request:", JSON.stringify(requestBody));

      const response = await fetch(this.config.baseUrl + "/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + this.config.apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error("VolcEngine API error response:", error);
        throw new Error("VolcEngine API error: " + response.status + " - " + error);
      }

      const data = await response.json();
      console.log("VolcEngine response:", JSON.stringify(data));

      if (Array.isArray(data.output) && data.output.length > 0) {
        const outputItem = data.output[0];
        console.log("VolcEngine outputItem:", JSON.stringify(outputItem));

        if (outputItem?.content && Array.isArray(outputItem.content) && outputItem.content.length > 0) {
          const contentItem = outputItem.content[0];
          if (contentItem?.text) {
            console.log("VolcEngine extracted text length:", contentItem.text.length);
            return contentItem.text;
          }
        }
      }
      console.error("VolcEngine unexpected response structure:", JSON.stringify(data));
      throw new Error("无法解析火山引擎的响应");
    } catch (error) {
      console.error("VolcEngine error:", error);
      throw error;
    }
  }

  private async volcEngineChatCompletionStream(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    onChunk: (chunk: string) => void,
    temperature = 0.7,
    maxTokens = 2000
  ): Promise<string> {
    try {
      const input = messages.map(msg => ({
        role: msg.role,
        content: [{ type: "input_text", text: msg.content }],
      }));

      const requestBody = {
        model: this.config.model,
        input,
        thinking: { type: "disabled" },
      };

      const response = await fetch(this.config.baseUrl + "/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + this.config.apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error("VolcEngine API error: " + response.status + " - " + error);
      }

      const data = await response.json();
      if (Array.isArray(data.output) && data.output.length > 0) {
        const outputItem = data.output[data.output.length > 1 ? 1 : 0];
        if (outputItem?.content && Array.isArray(outputItem.content) && outputItem.content.length > 0 && outputItem.content[0]?.text) {
          const text = outputItem.content[0].text;
          onChunk(text);
          return text;
        }
      }
      throw new Error("无法解析火山引擎的响应");
    } catch (error) {
      console.error("VolcEngine streaming error:", error);
      throw error;
    }
  }

  async chatCompletionJSON(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    temperature = 0.3,
    maxTokens = 2000
  ): Promise<any> {
    if (this.isVolcEngine()) {
      return this.volcEngineChatCompletionJSON(messages, temperature, maxTokens);
    }
    return this.openAIChatCompletionJSON(messages, temperature, maxTokens);
  }

  private async openAIChatCompletionJSON(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    temperature = 0.3,
    maxTokens = 2000
  ): Promise<any> {
    try {
      const response = await fetch(this.config.baseUrl + "/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + this.config.apiKey,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          temperature,
          max_tokens: maxTokens,
          response_format: { type: "json_object" },
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error("AI API error: " + response.status + " - " + error);
      }

      const data = await response.json();
      const content = data.choices[0]?.message?.content || "{}";
      return JSON.parse(content);
    } catch (error) {
      console.error("AI JSON error:", error);
      throw error;
    }
  }

  private async volcEngineChatCompletionJSON(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    temperature = 0.3,
    maxTokens = 2000
  ): Promise<any> {
    try {
      const input = messages.map(msg => ({
        role: msg.role,
        content: [{ type: "input_text", text: msg.content }],
      }));

      const requestBody = {
        model: this.config.model,
        input,
        thinking: { type: "disabled" },
      };

      const response = await fetch(this.config.baseUrl + "/responses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + this.config.apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error("VolcEngine API error: " + response.status + " - " + error);
      }

      const data = await response.json();
      if (Array.isArray(data.output) && data.output.length > 0) {
        const outputItem = data.output[0];
        if (outputItem?.content && Array.isArray(outputItem.content) && outputItem.content.length > 0 && outputItem.content[0]?.text) {
          return JSON.parse(outputItem.content[0].text);
        }
      }
      throw new Error("无法解析火山引擎的响应");
    } catch (error) {
      console.error("VolcEngine JSON error:", error);
      throw error;
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      if (this.isVolcEngine()) {
        const requestBody = {
          model: this.config.model,
          input: [{
            role: "user",
            content: [{ type: "input_text", text: "Hi" }],
          }],
          thinking: { type: "disabled" },
        };

        console.log("testConnection VolcEngine request:", JSON.stringify(requestBody));
        console.log("testConnection config:", JSON.stringify(this.config));

        const response = await fetch(this.config.baseUrl + "/responses", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": "Bearer " + this.config.apiKey,
          },
          body: JSON.stringify(requestBody),
        });

        console.log("testConnection VolcEngine response status:", response.status);
        if (!response.ok) {
          const errorText = await response.text();
          console.error("testConnection VolcEngine error:", errorText);
        }
        return response.ok;
      } else {
        await this.chatCompletion([{ role: "user", content: "test" }], 0, 10);
        return true;
      }
    } catch (error) {
      console.error("testConnection error:", error);
      return false;
    }
  }

  updateConfig(config: AIConfig): void {
    this.config = config;
  }

  getConfig(): AIConfig {
    return { ...this.config };
  }
}
