// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { Middleware } from "redux";
import { call, type SagaGenerator } from "typed-redux-saga";

import type { View } from "@com.mgmtp.a12.client/client-core";

import { CRUDOverviewView as OverviewCRUD } from "./components/overview-engine.js";
import { crudMiddlewareWithoutValidation } from "./middlewares.js";
import { deleteRowSaga, selectRowSaga, createNewDocumentSaga } from "./sagas.js";

export namespace CRUDFactories {
	/**
	 * The CRUD sagas: create, open and delete documents for the CRUD overview view.
	 */
	export function createSagas(): (() => SagaGenerator<void>)[] {
		return [
			function* (): SagaGenerator<void> {
				yield* call(createNewDocumentSaga);
			},
			function* (): SagaGenerator<void> {
				yield* call(selectRowSaga);
			},
			function* (): SagaGenerator<void> {
				yield* call(deleteRowSaga);
			}
		];
	}

	/**
	 * Returns the CRUD overview view for the view name `"OverviewCRUD"`, `undefined` otherwise.
	 * The CRUD form view is not included; take it from `CRUDViews`.
	 */
	export function createCRUDRenderer(componentName: string): React.ComponentType<View> | undefined {
		return Views[componentName];
	}

	/**
	 * The CRUD middleware: turns save, submit and cancel event buttons of any Form Engine view
	 * into activity actions.
	 */
	export function createCRUDMiddleware(): Middleware {
		return crudMiddlewareWithoutValidation;
	}
}

const Views: { readonly [name: string]: React.ComponentType<View> } = {
	OverviewCRUD
};
