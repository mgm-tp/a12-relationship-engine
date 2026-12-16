// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import {
	Query,
	type ModelGraph,
	type JsonRpc2Request,
	type JsonRpc2Response,
	type QueryJsonRpc2Request,
	type QueryJsonRpc2Response,
	type DocumentJsonRpc2Request,
	type RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";
import type { DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade";

import { relationshipsBelow } from "./fakeCdmPaths.js";

export interface StoredDocument {
	readonly documentModelName: string;
	readonly document: object;
}

export interface LinkEnd {
	readonly role: string;
	readonly docRef: string;
}

export interface StoredLink {
	readonly relationshipModel: string;
	readonly source: LinkEnd;
	readonly target: LinkEnd;
	readonly linkDocRef?: string;
}

type Query = QueryJsonRpc2Request["params"]["query"] & { constraint?: { value?: unknown } };
type ServerLink = QueryJsonRpc2Response.Link;

const SPEL_CREATED_DOC_REF = /^#\{#(\w+)\.metadata\.docRef\}$/;

export class FakeDataServices {
	readonly documents = new Map<string, StoredDocument>();
	readonly links = new Map<string, StoredLink>();
	readonly writes: string[] = [];
	readonly queries: string[] = [];
	private queryFailuresLeft = 0;
	private readonly documentCounters = new Map<string, number>();
	private linkCounter = 0;

	constructor(
		private readonly modelGraph: ModelGraph,
		private readonly cdm?: DocumentModel
	) {}

	failNextQuery(): void {
		this.queryFailuresLeft = 1;
	}

	addDocument(documentModelName: string, document: object): string {
		const count = (this.documentCounters.get(documentModelName) ?? 0) + 1;
		this.documentCounters.set(documentModelName, count);
		const docRef = `${documentModelName}/${count}`;
		this.documents.set(docRef, { documentModelName, document });

		return docRef;
	}

	addLink(relationshipModel: string, source: LinkEnd, target: LinkEnd, linkDocument?: object): string {
		const linkId = String(++this.linkCounter);
		const linkDocRef = linkDocument ? this.addLinkDocument(relationshipModel, linkDocument) : undefined;
		this.links.set(linkId, { relationshipModel, source, target, linkDocRef });

		return linkId;
	}

	handle(requests: readonly JsonRpc2Request[]): JsonRpc2Response[] {
		const mintedDocRefs = new Map<string, string>();

		return requests.map((request) => this.answer(request, mintedDocRefs));
	}

	private answer(request: JsonRpc2Request, mintedDocRefs: Map<string, string>): JsonRpc2Response {
		const ok = (result: object): JsonRpc2Response => ({ jsonrpc: "2.0", id: request.id, result });

		switch (request.method) {
			case "ADD_DOCUMENT": {
				const { documentModelName, document } = (request as DocumentJsonRpc2Request.AddJsonRpc2Request).params;
				const docRef = this.addDocument(documentModelName, document);
				mintedDocRefs.set(String(request.id), docRef);
				this.writes.push(`ADD_DOCUMENT ${documentModelName}`);

				return ok({ docRef });
			}

			case "MODIFY_DOCUMENT": {
				const { docRef, document } = (request as DocumentJsonRpc2Request.ModifyJsonRpc2Request).params;
				const stored = this.documents.get(docRef);
				assertStored(stored, `MODIFY_DOCUMENT of unknown ${docRef}`);
				this.documents.set(docRef, { ...stored, document });
				this.writes.push(`MODIFY_DOCUMENT ${docRef}`);

				return ok({ docRef });
			}

			case "ADD_LINK": {
				const { linkDescriptor, linkDocument } = (request as RelationshipJsonRpc2request.AddLinkJsonRpc2request).params;
				const [source, target] = linkDescriptor.entities.map((entity) => ({
					role: entity.role,
					docRef: resolveDocRef(entity.docRef, mintedDocRefs)
				}));
				const linkId = this.addLink(linkDescriptor.relationshipModel, source, target, linkDocument);
				this.writes.push(`ADD_LINK ${linkDescriptor.relationshipModel} ${source.docRef}->${target.docRef}`);

				return ok({ id: linkId, linkDescriptor: { ...linkDescriptor, entities: [source, target] } });
			}

			case "MODIFY_LINK": {
				const { linkRef, linkDocument } = (request as RelationshipJsonRpc2request.ModifyLinkJsonRpc2request).params;
				this.writes.push(`MODIFY_LINK ${linkRef.id}`);
				const link = this.links.get(linkRef.id);

				if (link === undefined) {
					return ok({});
				}

				const linkDocRef = link.linkDocRef ?? this.addLinkDocument(link.relationshipModel, {});
				const linkDocumentModel = this.documents.get(linkDocRef);
				assertStored(linkDocumentModel, `link document ${linkDocRef} missing`);
				this.documents.set(linkDocRef, { ...linkDocumentModel, document: linkDocument ?? {} });
				this.links.set(linkRef.id, { ...link, linkDocRef });

				return ok({});
			}

			case "DELETE_LINK": {
				const { linkRef } = (request as RelationshipJsonRpc2request.DeleteLinkJsonRpc2request).params;
				this.writes.push(`DELETE_LINK ${linkRef.id}`);
				const link = this.links.get(linkRef.id);
				this.links.delete(linkRef.id);

				if (link?.linkDocRef) {
					this.documents.delete(link.linkDocRef);
				}

				return ok({});
			}

			case "QUERY": {
				const query = (request as QueryJsonRpc2Request).params.query as Query;
				this.queries.push(`QUERY ${String(query.constraint?.value)} ${query.fields?.join(",") ?? "root"}`);

				if (this.queryFailuresLeft > 0) {
					this.queryFailuresLeft--;
					throw [{ jsonrpc: "2.0", id: request.id, error: { code: -32000, message: "query failed" } }];
				}

				return ok(this.documentGraphOf(query));
			}

			default:
				return ok({});
		}
	}

	private addLinkDocument(relationshipModel: string, linkDocument: object): string {
		const relationship = this.modelGraph.relationshipModels.find((model) => model.header.id === relationshipModel);
		const linkDocumentModel = relationship?.content.linkDocumentModel;
		assertStored(linkDocumentModel, `relationship ${relationshipModel} has no link document model`);

		return this.addDocument(linkDocumentModel, linkDocument);
	}

	private documentGraphOf(query: Query): { entries: object[]; links: ServerLink[] } {
		const rootDocRef = String(query.constraint?.value);
		const root = this.documents.get(rootDocRef);

		if (root === undefined) {
			return { entries: [], links: [] };
		}

		const followed = query.fields ? relationshipsBelow(this.cdm, query.fields[0]) : undefined;
		const links: ServerLink[] = [];
		const visited = new Set<string>();
		const visit = (docRef: string, depth: number): void => {
			if (visited.has(docRef)) {
				return;
			}

			visited.add(docRef);

			for (const [linkId, link] of this.links) {
				if (link.source.docRef !== docRef || (followed && !followed.has(link.relationshipModel))) {
					continue;
				}

				const target = this.documents.get(link.target.docRef);
				assertStored(target, `link ${linkId} points to unknown ${link.target.docRef}`);
				links.push(childItem(linkId, link, target, depth));

				if (link.linkDocRef) {
					const linkDocument = this.documents.get(link.linkDocRef);
					assertStored(linkDocument, `link document ${link.linkDocRef} missing`);
					links.push({
						...childItem(linkId, link, linkDocument, depth),
						type: Query.DocumentTreeNodeType.LINK,
						docRef: link.linkDocRef
					});
				}

				visit(link.target.docRef, depth + 1);
			}
		};

		visit(rootDocRef, 1);

		return { entries: [{ ...root, docRef: rootDocRef }], links };
	}
}

function childItem(linkId: string, link: StoredLink, document: StoredDocument, depth: number): ServerLink {
	return {
		type: Query.DocumentTreeNodeType.CHILD,
		linkId,
		depth,
		relationshipModel: link.relationshipModel,
		sourceRole: link.source.role,
		sourceDocRef: link.source.docRef,
		targetRole: link.target.role,
		targetDocRef: link.target.docRef,
		docRef: link.target.docRef,
		documentModelName: document.documentModelName,
		document: document.document as ServerLink["document"]
	};
}

function resolveDocRef(docRef: string, mintedDocRefs: Map<string, string>): string {
	const operationId = SPEL_CREATED_DOC_REF.exec(docRef)?.[1];

	if (operationId === undefined) {
		return docRef;
	}

	const minted = mintedDocRefs.get(operationId);
	assertStored(minted, `${docRef} refers to an ADD_DOCUMENT that is not part of this batch`);

	return minted;
}

function assertStored<T>(value: T | undefined | null, message: string): asserts value is T {
	if (value === undefined || value === null) {
		throw new Error(message);
	}
}
