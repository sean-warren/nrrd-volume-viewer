import type { VolumeData, VolumeParser } from "../../types/volume";
import { NRRDParser } from "./NRRDParser";

/** Registered parsers */
const parsers: VolumeParser[] = [
  new NRRDParser(),
  // Add new parsers here:
];

/**
 * Get the appropriate parser for a filename
 *
 * @param filename - The filename to get the parser for
 * @returns The parser for the filename
 * @throws If no parser is available for the filename
 */
function getParserForFile(filename: string): VolumeParser {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const parser = parsers.find((p) => p.extensions.includes(ext));
  if (!parser) throw new Error(`No parser available for .${ext} files`);

  return parser;
}

/**
 * Load a volume from a URL
 *
 * @param url - The URL to load the volume from
 * @returns The volume data
 * @throws If the volume cannot be loaded
 */
export async function loadVolume(url: string): Promise<VolumeData> {
  const parser = getParserForFile(url);

  const response = await fetch(url);
  if (!response.ok)
    throw new Error(
      `Failed to fetch volume: ${response.status} ${response.statusText}`
    );

  const buffer = await response.arrayBuffer();
  return parser.parse(buffer);
}
