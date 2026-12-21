// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	type JsonRpc2Request,
	type QueryJsonRpc2Request,
	type DocumentJsonRpc2Request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

export interface BaseUrlOption {
	baseUrl: string;
}

export const BaseUrlOption = {
	baseUrl: {
		alias: "url",
		description: "Base url of the Services",
		default: "http://localhost:17090"
	}
};

export interface PresetsOption {
	presets: string[] | string;
}

export const PresetsOption = {
	default: "all",
	choices: ["all", "relationship", "cdm"],
	array: true,
	type: "string"
} as const;

export interface RequestsCreator {
	(): JsonRpc2Request[];
}

export type PresetMap<T> = Record<string, T[] | undefined>;

export function resolvePresets<T>(params: PresetsOption & { presetMap: PresetMap<T> }): T[] {
	const { presets, presetMap } = params;

	const presetList = Array.isArray(presets) ? presets : [presets];
	const result = new Set<T>();

	presetList.forEach((preset) => presetMap[preset]?.forEach((values) => result.add(values)));

	if (presetList.includes("all")) {
		Object.values(presetMap).forEach((values) => values?.forEach((value) => result.add(value)));
	}

	return [...result];
}

export function listDocuments(documentModel: string, limit = 9999): QueryJsonRpc2Request {
	return {
		jsonrpc: "2.0",
		id: `ListDocuments${documentModel}`,
		method: "QUERY",
		params: {
			query: {
				projectionName: "document",
				targetDocumentModel: documentModel,
				sort: [],
				paging: { pageSize: limit, pageNumber: 0 }
			}
		}
	};
}

export function deleteDocument(docRef: string): DocumentJsonRpc2Request.DeleteJsonRpc2Request {
	return {
		jsonrpc: "2.0",
		id: `DELETE_DOCUMENT/${docRef}`,
		method: "DELETE_DOCUMENT",
		params: { locale: "en_US", docRef }
	};
}
