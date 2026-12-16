// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module server-connectors
 */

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
 * Map of request selector factories that can be customized.
 * When customizing, always spread the default factories.
 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
 * @legacy
 */
export interface RequestSelectorMap {
	/** Build a request to load relationship candidates. */
	loadCandidates: (config: RequestSelectorMap.LoadCandidatesConfig) => Selector<QueryJsonRpc2Request>;
	/** Build a request to load relationship links. */
	loadLinks: (config: RequestSelectorMap.LoadLinksConfig) => Selector<QueryJsonRpc2Request>;
	/** Build a request to load document graph. */
	loadDocumentGraph: (config: RequestSelectorMap.LoadDocumentGraphConfig) => Selector<QueryJsonRpc2Request>;

	addDocument: (config: RequestSelectorMap.AddDocumentConfig) => Selector<DocumentJsonRpc2Request.AddJsonRpc2Request>;
	modifyDocument: (
		config: RequestSelectorMap.ModifyDocumentConfig
	) => Selector<DocumentJsonRpc2Request.ModifyJsonRpc2Request>;
	deleteDocument: (
		config: RequestSelectorMap.DeleteDocumentConfig
	) => Selector<DocumentJsonRpc2Request.DeleteJsonRpc2Request>;
	addLink: (config: RequestSelectorMap.AddLinkConfig) => Selector<RelationshipJsonRpc2request.AddLinkJsonRpc2request>;
	modifyLink: (
		config: RequestSelectorMap.ModifyLinkConfig
	) => Selector<RelationshipJsonRpc2request.ModifyLinkJsonRpc2request>;
	deleteLink: (
		config: RequestSelectorMap.DeleteLinkConfig
	) => Selector<RelationshipJsonRpc2request.DeleteLinkJsonRpc2request>;
}

/**
 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
 * @legacy
 */
export namespace RequestSelectorMap {
	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface BaseConfig {
		id: string;
		activityId: string;
	}

	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface LoadCandidatesConfig extends BaseConfig {
		targetDocumentModel: string;
		paging: Query.Paging;
		constraint?: Query.Operator;
		sort?: Query.Order[];
		links: Query.QueryLink[];
		fields?: string[];
		exclude?: boolean;
	}

	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface LoadLinksConfig extends BaseConfig {
		targetDocumentModel: string;
		paging: Query.Paging;
		constraint?: Query.Operator;
		sort?: Query.Order[];
		links: Query.QueryLink[];
		fields?: string[];
		exclude?: boolean;
	}

	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface LoadDocumentGraphConfig extends BaseConfig {
		targetDocumentModel: string;
		fields?: string[];
		constraint?: Query.Operator;
		paging: Query.Paging;
	}

	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface AddDocumentConfig extends BaseConfig {
		modelId: string;
		document: object;
	}

	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface ModifyDocumentConfig extends BaseConfig {
		docRef: string;
		document: object;
	}

	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface DeleteDocumentConfig extends BaseConfig {
		docRef: string;
	}

	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface AddLinkConfig extends BaseConfig {
		linkRef: Relationship.LinkRef;
		linkDocument?: object;
	}

	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface ModifyLinkConfig extends BaseConfig {
		linkRef: Relationship.LinkRef;
		linkDocument?: object;
	}

	/**
	 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
	 * @legacy
	 */
	export interface DeleteLinkConfig extends BaseConfig {
		linkRef: Relationship.LinkRef;
	}
}

/**
 * @deprecated Use the new architecture's `RequestSelectorMapNG` instead.
 * @legacy
 */
export const DefaultRequestSelectorMap: RequestSelectorMap = {
	loadCandidates: (config) => () => {
		const { id, targetDocumentModel, paging, constraint, sort, links, fields, exclude } = config;

		return RequestBuilder.query(id, {
			projectionName: "document",
			targetDocumentModel,
			paging,
			constraint,
			sort,
			links,
			fields,
			exclude
		});
	},
	loadLinks: (config) => () => {
		const { id, targetDocumentModel, paging, constraint, sort, links, fields, exclude } = config;

		return RequestBuilder.query(id, {
			projectionName: "document",
			targetDocumentModel,
			paging,
			constraint,
			sort,
			links,
			fields,
			exclude
		});
	},
	loadDocumentGraph: (config) => () => {
		const { id, targetDocumentModel, fields, constraint, paging } = config;

		return RequestBuilder.query(id, {
			projectionName: "document-graph",
			targetDocumentModel,
			fields,
			constraint,
			paging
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
