// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type Selector, LocaleSelectors } from "@com.mgmtp.a12.client/client-core";
import type {
	Query,
	Relationship,
	QueryJsonRpc2Request,
	DocumentJsonRpc2Request,
	RelationshipJsonRpc2request
} from "@com.mgmtp.a12.dataservices/dataservices-access";

import { RequestBuilder } from "./requestBuilder.js";

/**
 * @experimental Be aware that the API might be changed even in a minor release.
 *
 * Map of request selector factories for customizing how RE builds server requests.
 * When customizing, spread {@link DefaultRequestSelectorMapNG} and override specific methods.
 *
 * Query variable placeholders are substituted after this map runs, so a custom map always observes
 * them unresolved and must treat them as opaque — see the Query Variables chapter of the
 * documentation.
 */
export interface RequestSelectorMapNG {
	/** Build query request for loading available items (DualPane available items pane). */
	queryCandidates(config: RequestSelectorMapNG.QueryCandidatesConfig): Selector<QueryJsonRpc2Request>;

	/**
	 * Build query request for loading links.
	 * Used by DualPane link pane, TableList, and DropDown selected items.
	 * The config's `context` field distinguishes the caller.
	 */
	queryLinks(config: RequestSelectorMapNG.QueryLinksConfig): Selector<QueryJsonRpc2Request>;

	/** Build query request for loading a single document. */
	queryDocument(config: RequestSelectorMapNG.QueryDocumentConfig): Selector<QueryJsonRpc2Request>;

	/** Build query request for loading a CDM document graph. */
	queryDocumentGraph(config: RequestSelectorMapNG.QueryDocumentGraphConfig): Selector<QueryJsonRpc2Request>;

	addDocument(config: RequestSelectorMapNG.AddDocumentConfig): Selector<DocumentJsonRpc2Request.AddJsonRpc2Request>;
	modifyDocument(
		config: RequestSelectorMapNG.ModifyDocumentConfig
	): Selector<DocumentJsonRpc2Request.ModifyJsonRpc2Request>;
	deleteDocument(
		config: RequestSelectorMapNG.DeleteDocumentConfig
	): Selector<DocumentJsonRpc2Request.DeleteJsonRpc2Request>;

	addLink(config: RequestSelectorMapNG.AddLinkConfig): Selector<RelationshipJsonRpc2request.AddLinkJsonRpc2request>;
	modifyLink(
		config: RequestSelectorMapNG.ModifyLinkConfig
	): Selector<RelationshipJsonRpc2request.ModifyLinkJsonRpc2request>;
	deleteLink(
		config: RequestSelectorMapNG.DeleteLinkConfig
	): Selector<RelationshipJsonRpc2request.DeleteLinkJsonRpc2request>;
}

export namespace RequestSelectorMapNG {
	export interface BaseConfig {
		readonly activityId: string;
		readonly id: string;
	}

	export interface QueryCandidatesConfig extends BaseConfig {
		readonly targetDocumentModel: string;
		readonly paging: Query.Paging;
		readonly constraint?: Query.Operator;
		readonly sort?: Query.Order[];
		readonly links?: Query.QueryLink[];
		readonly fields?: string[];
		/** Distinguishes the calling context for customization. */
		readonly context?: "dropdown" | "dropdown-inherited-init" | "dualPane" | "tableList";
	}

	export interface QueryLinksConfig extends BaseConfig {
		readonly targetDocumentModel: string;
		readonly paging: Query.Paging;
		readonly constraint?: Query.Operator;
		readonly sort?: Query.Order[];
		readonly links?: Query.QueryLink[];
		readonly fields?: string[];
		readonly exclude?: boolean;
		/** Distinguishes the calling context for customization. */
		readonly context?: "dualPane" | "tableList" | "dropdown";
	}

	export interface QueryDocumentConfig extends BaseConfig {
		readonly targetDocumentModel: string;
		readonly constraint?: Query.Operator;
		readonly fields?: string[];
		/** Link projections to include in the document query response. */
		readonly links?: Query.QueryLink[];
	}

	export interface QueryDocumentGraphConfig extends BaseConfig {
		readonly targetDocumentModel: string;
		readonly paging: Query.Paging;
		readonly constraint?: Query.Operator;
		readonly fields?: string[];
	}

	export interface AddDocumentConfig extends BaseConfig {
		readonly modelId: string;
		readonly document: object;
	}

	export interface ModifyDocumentConfig extends BaseConfig {
		readonly docRef: string;
		readonly document: object;
	}

	export interface DeleteDocumentConfig extends BaseConfig {
		readonly docRef: string;
	}

	export interface AddLinkConfig extends BaseConfig {
		readonly linkRef: Relationship.LinkRef;
		readonly linkDocument?: object;
	}

	export interface ModifyLinkConfig extends BaseConfig {
		readonly linkRef: Relationship.LinkRef;
		readonly linkDocument?: object;
	}

	export interface DeleteLinkConfig extends BaseConfig {
		readonly linkRef: Relationship.LinkRef;
	}
}

/** Default implementation using `RequestBuilder`. */
export const DefaultRequestSelectorMapNG: RequestSelectorMapNG = {
	queryCandidates: (config) => () => {
		return RequestBuilder.query(config.id, {
			projectionName: "document",
			targetDocumentModel: config.targetDocumentModel,
			paging: config.paging,
			constraint: config.constraint,
			sort: config.sort,
			links: config.links,
			fields: config.fields
		});
	},
	queryLinks: (config) => () => {
		return RequestBuilder.query(config.id, {
			projectionName: "document",
			targetDocumentModel: config.targetDocumentModel,
			paging: config.paging,
			constraint: config.constraint,
			sort: config.sort,
			links: config.links,
			fields: config.fields,
			exclude: config.exclude
		});
	},
	queryDocument: (config) => () => {
		return RequestBuilder.query(config.id, {
			projectionName: "document",
			targetDocumentModel: config.targetDocumentModel,
			paging: { pageNumber: 0, pageSize: 1 },
			constraint: config.constraint,
			fields: config.fields,
			links: config.links
		});
	},
	queryDocumentGraph: (config) => () => {
		return RequestBuilder.query(config.id, {
			projectionName: "document-graph",
			targetDocumentModel: config.targetDocumentModel,
			paging: config.paging,
			constraint: config.constraint,
			fields: config.fields
		});
	},

	addDocument:
		({ id, modelId, document }) =>
		(state) => {
			const locale = LocaleSelectors.locale()(state);

			return RequestBuilder.addDocument(id, modelId, document, locale);
		},
	modifyDocument:
		({ id, docRef, document }) =>
		(state) => {
			const locale = LocaleSelectors.locale()(state);

			return RequestBuilder.modifyDocument(id, docRef, document, locale);
		},
	deleteDocument:
		({ id, docRef }) =>
		(state) => {
			const locale = LocaleSelectors.locale()(state);

			return RequestBuilder.deleteDocument(id, docRef, locale);
		},
	addLink:
		({ id, linkRef, linkDocument }) =>
		() => {
			const req = RequestBuilder.addLink(linkRef, linkDocument);

			return { ...req, id };
		},
	modifyLink:
		({ id, linkRef, linkDocument }) =>
		() => {
			const req = RequestBuilder.modifyLink(linkRef, linkDocument);

			return { ...req, id };
		},
	deleteLink:
		({ id, linkRef }) =>
		() => {
			const req = RequestBuilder.deleteLink(linkRef);

			return { ...req, id };
		}
};
