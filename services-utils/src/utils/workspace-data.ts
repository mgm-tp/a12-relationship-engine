// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type {
	JsonRpc2Request,
	DocumentJsonRpc2Request,
	RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

/**
 * Converts seed JSON-RPC batches into SME workspace data files (`data/documents`, `data/links`).
 *
 * Import contract (Data Services sme-workspace support): `data/workspacedata_items.json` lists every
 * document and link. Its keys carry the identity (documents `<Model>/<docId>`, links `<linkId>`);
 * `fileName` locates the file, prefixed with the workspace folder name, which the importer ignores.
 * Link fields are separate documents referenced through `linkDocumentDocRef`.
 */

const LOCALE = "en";
const FILE_NAME_PREFIX = "workspace/data";
const DOC_REF_EXPRESSION = /^#\{#(.+)\.metadata\.docRef\}$/;

export interface WorkspaceDataFile {
	/** Path relative to the workspace `data` directory, e.g. `documents/Product-document/AddProductdocument0.json`. */
	readonly relativePath: string;
	readonly content: string;
}

/**
 * @param requests seed batch with `ADD_DOCUMENT` and `ADD_LINK` requests; a link refers to a document
 * of the same batch through `#{#<requestId>.metadata.docRef}`
 * @param linkDocumentModels link document model name per relationship model
 */
export function buildWorkspaceData(
	requests: readonly JsonRpc2Request[],
	linkDocumentModels: Readonly<Record<string, string | undefined>>
): WorkspaceDataFile[] {
	const files: WorkspaceDataFile[] = [];
	const fileNames = new Set<string>();
	const linkCountByAnchor = new Map<string, number>();
	const docRefByRequestId = new Map<string, string>();
	const metaDocuments: Record<string, { fileName: string }> = {};
	const metaLinks: Record<string, { fileName: string }> = {};

	function addFile(relativePath: string, value: object) {
		// The importer needs file names unique across the whole tree, not per folder.
		const fileName = relativePath.split("/").at(-1) ?? relativePath;

		if (fileNames.has(fileName)) {
			throw new Error(`Duplicate workspace data file name: ${fileName}`);
		}

		fileNames.add(fileName);
		files.push({ relativePath, content: `${JSON.stringify(value, undefined, 2)}\n` });
	}

	function addDocument(model: string, documentId: string, document: object) {
		const relativePath = `documents/${model}/${documentId}.json`;

		metaDocuments[`${model}/${documentId}`] = { fileName: `${FILE_NAME_PREFIX}/${relativePath}` };
		addFile(relativePath, { document, documentModelName: model, locale: LOCALE });

		return `${model}/${documentId}`;
	}

	for (const request of requests) {
		if (request.method === "ADD_DOCUMENT") {
			const { params } = request as DocumentJsonRpc2Request.AddJsonRpc2Request;
			const documentId = fileSafe(String(request.id));

			docRefByRequestId.set(String(request.id), addDocument(params.documentModelName, documentId, params.document));
		}
	}

	for (const request of requests) {
		if (request.method === "ADD_DOCUMENT") {
			continue;
		}

		if (request.method !== "ADD_LINK") {
			throw new Error(`Unsupported seed request ${request.method} (${String(request.id)})`);
		}

		const { linkDescriptor, linkDocument } = (request as RelationshipJsonRpc2request.AddLinkJsonRpc2request).params;
		const { relationshipModel } = linkDescriptor;
		const linkId = fileSafe(String(request.id));
		let linkDocumentDocRef: string | null = null;

		if (linkDocument) {
			const linkDocumentModel = linkDocumentModels[relationshipModel];

			if (!linkDocumentModel) {
				throw new Error(`Link ${String(request.id)} has fields, but ${relationshipModel} has no link document model`);
			}

			linkDocumentDocRef = addDocument(linkDocumentModel, `${linkId}_fields`, linkDocument);
		}

		const relativePath = `links/${relationshipModel}/${linkId}.json`;

		metaLinks[linkId] = { fileName: `${FILE_NAME_PREFIX}/${relativePath}` };
		addFile(relativePath, {
			relationshipModel,
			entities: linkDescriptor.entities.map(function toWorkspaceEntity({ role, docRef }, entityIndex) {
				const workspaceDocRef = docRefByRequestId.get(DOC_REF_EXPRESSION.exec(String(docRef))?.[1] ?? "");

				if (!workspaceDocRef) {
					throw new Error(`Link ${String(request.id)} refers to an unknown document: ${String(docRef)}`);
				}

				const anchor = `${relationshipModel}|${role}|${workspaceDocRef}`;
				const linkIndex = linkCountByAnchor.get(anchor) ?? 0;

				linkCountByAnchor.set(anchor, linkIndex + 1);

				return {
					role,
					modelName: workspaceDocRef.split("/")[0],
					docRef: workspaceDocRef,
					roleOrder: roleOrder(linkIndex, entityIndex === 0)
				};
			}),
			linkDocumentDocRef
		});
	}

	addFile("workspacedata_items.json", { documents: metaDocuments, attachments: {}, links: metaLinks });

	return files;
}

const ROLE_ORDER_BASE = "s".repeat(80);

/**
 * Sort key of the n-th link (zero based) of one document in one role. The importer stores `roleOrder` as
 * given, and an empty key leaves the link order undefined. `ADD_LINK` puts a new link before the
 * existing ones for the first entity of the link descriptor and after them for the others; these keys
 * keep that order, using letters only so that Data Services can insert between them later.
 */
function roleOrder(linkIndex: number, prepend: boolean): string {
	if (linkIndex === 0) {
		return ROLE_ORDER_BASE;
	}

	const prefix = ROLE_ORDER_BASE.slice(0, -1);

	// Prepending walks down from "r" to "b", then "ab", "aab", ...: each key sorts before the previous one.
	if (prepend) {
		const steps = "rqponmlkjihgfedcb";

		return linkIndex <= steps.length
			? prefix + steps[linkIndex - 1]
			: `${prefix}${"a".repeat(linkIndex - steps.length)}b`;
	}

	// Appending walks up from "t" to "z", then "zt" ... "zz", "zzt", ...: each key sorts after the previous one.
	const steps = "tuvwxyz";
	const zCount = Math.floor((linkIndex - 1) / steps.length);

	return prefix + "z".repeat(zCount) + steps[(linkIndex - 1) % steps.length];
}

/** Keeps file names portable and dot-free; the importer treats everything after the last dot as extension. */
function fileSafe(id: string): string {
	return id.replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
}
