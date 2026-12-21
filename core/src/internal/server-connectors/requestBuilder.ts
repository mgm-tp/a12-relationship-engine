// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module server-connectors
 */

import {
	type QueryJsonRpc2Request,
	type LoadThumbnailUrlsJsonRpc2,
	type DocumentJsonRpc2Request,
	type Query,
	type RelationshipJsonRpc2request,
	type Relationship
} from "@com.mgmtp.a12.dataservices/dataservices-access";
import { type Locale } from "@com.mgmtp.a12.utils/utils-localization/lib/main/index.js";

const JSON_RPC_VERSION = "2.0";
let requestCounter = 0;
export const RequestBuilder = {
	addDocument(
		id: string,
		documentModelName: string,
		document: object,
		locale: Locale
	): DocumentJsonRpc2Request.AddJsonRpc2Request {
		return {
			jsonrpc: JSON_RPC_VERSION,
			method: "ADD_DOCUMENT",
			id,
			params: {
				documentModelName,
				document,
				// Data Services requires only the language
				locale: locale.language
			}
		};
	},

	modifyDocument(
		id: string,
		docRef: string,
		document: object,
		locale: Locale
	): DocumentJsonRpc2Request.ModifyJsonRpc2Request {
		return {
			jsonrpc: JSON_RPC_VERSION,
			method: "MODIFY_DOCUMENT",
			id,
			params: {
				docRef,
				document,
				// Data Services requires only the language
				locale: locale.language
			}
		};
	},

	deleteDocument(id: string, docRef: string, locale: Locale): DocumentJsonRpc2Request.DeleteJsonRpc2Request {
		return {
			jsonrpc: JSON_RPC_VERSION,
			method: "DELETE_DOCUMENT",
			id,
			params: {
				docRef,
				// Data Services requires only the language
				locale: locale.language
			}
		};
	},

	addLink(linkRef: Relationship.LinkRef, linkDocument?: object): RelationshipJsonRpc2request.AddLinkJsonRpc2request {
		return {
			jsonrpc: JSON_RPC_VERSION,
			id: linkRef.id,
			method: "ADD_LINK",
			params: { linkDescriptor: linkRef.linkDescriptor, linkDocument }
		};
	},

	modifyLink(
		linkRef: Relationship.LinkRef,
		linkDocument?: object
	): RelationshipJsonRpc2request.ModifyLinkJsonRpc2request {
		return {
			jsonrpc: JSON_RPC_VERSION,
			id: linkRef.id,
			method: "MODIFY_LINK",
			params: { linkRef, linkDocument }
		};
	},

	deleteLink(linkRef: Relationship.LinkRef): RelationshipJsonRpc2request.DeleteLinkJsonRpc2request {
		return {
			jsonrpc: JSON_RPC_VERSION,
			id: linkRef.id,
			method: "DELETE_LINK",
			params: { linkRef }
		};
	},
	/**
	 * Loads *all* thumbnail urls for all attachments that are referenced in
	 * the result set of the previous rpc operation.
	 */
	loadAllThumbnailURLs(): LoadThumbnailUrlsJsonRpc2.Request {
		return {
			jsonrpc: JSON_RPC_VERSION,
			id: `loadurls-${requestCounter++}`,
			method: "LOAD_THUMBNAIL_URLS_INTERNAL",
			params: {}
		};
	},

	query<QueryRoot extends Query.QueryRoot>(id: string, query: QueryRoot): QueryJsonRpc2Request<QueryRoot> {
		return {
			jsonrpc: JSON_RPC_VERSION,
			method: "QUERY",
			id,
			params: { query }
		};
	}
};
