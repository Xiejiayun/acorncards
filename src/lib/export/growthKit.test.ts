import { describe, expect, it } from "vitest";
import { buildZipBuffer, crc32 } from "@/lib/export/zipBuilder";
import { generateXhsCopywriting } from "@/lib/export/copywriter";

describe("Zero-Dep ZIP Builder & XHS Copywriter", () => {
  it("computes standard IEEE 802.3 CRC32 checksums accurately", () => {
    // Standard test vector: CRC32("123456789") === 0xcbf43926
    expect(crc32(Buffer.from("123456789", "ascii"))).toBe(0xcbf43926);
  });

  it("produces a valid ZIP archive with local headers, central directory, and EOCD signature", () => {
    const zip = buildZipBuffer([
      { name: "01-小红书组图/01-apple.png", data: Buffer.from("fake-png-bytes") },
      { name: "05-小红书爆款发布文案.txt", data: Buffer.from("hello 橡果词卡", "utf8") },
    ]);

    // Starts with Local File Header signature PK\x03\x04
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    // Ends with EOCD signature PK\x05\x06 (22 bytes from end)
    expect(zip.readUInt32LE(zip.length - 22)).toBe(0x06054b50);
    // Entry count in EOCD === 2
    expect(zip.readUInt16LE(zip.length - 12)).toBe(2);
  });

  it("generates 3 viral XHS titles, emoji body, and parenting hashtags", () => {
    const copy = generateXhsCopywriting({
      title: "甜蜜水果启蒙",
      topic: "Fruits 水果",
      accent: "US",
      watermarkText: "@橡果词卡 · AcornCards",
      cards: [
        {
          word: "apple",
          phoneticUS: "/ˈæp.əl/",
          phoneticUK: "/ˈæp.əl/",
          meaningZh: "苹果",
          exampleEn: "This red apple is sweet!",
          exampleZh: "这个红苹果好甜呀！",
        },
      ],
    });

    expect(copy.titles).toHaveLength(3);
    expect(copy.body).toContain("apple");
    expect(copy.body).toContain("/ˈæp.əl/");
    expect(copy.hashtags).toContain("#自然拼读");
    expect(copy.fullPostText).toContain("推荐爆款标题");
  });
});
