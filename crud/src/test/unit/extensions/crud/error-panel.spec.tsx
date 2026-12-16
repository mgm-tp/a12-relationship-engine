// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { Provider } from "react-redux";

import { render, screen } from "@testing-library/react";
import { test, expect, describe, vi } from "vitest";

import type { Activity } from "@com.mgmtp.a12.client/client-core";
import { defaultDataFormats, defaultValueConversion } from "@com.mgmtp.a12.utils/utils-localization";
import type { Locale, Localizer } from "@com.mgmtp.a12.utils/utils-localization";
import { LocalizerContext } from "@com.mgmtp.a12.utils/utils-localization-react";
import type { LocalizerContextProps } from "@com.mgmtp.a12.utils/utils-localization-react";

import { ErrorPanel } from "../../../../internal/components/error-panel.js";
import {
	createInternalClientError,
	createRelationshipServerError,
	createSavingFailedError,
	createUnexpectedError
} from "../../../mocks/errors/activity-error.js";
import {
	createJsonRpc2ResponseError,
	createJsonRpc2ResponseErrorWithoutExceptionData
} from "../../../mocks/errors/server-exceptions.js";
import { createGeneralStore } from "../../../mocks/store/store.js";
import { createActivity } from "../../../utils/activity.js";
import { US_LOCALE } from "../../../utils/localization.js";
import { TestWrapper } from "../../../utils/testWrapper.js";

const activityId = "crud-error-activity";

function defaultLocalizer(locale: Locale): Localizer {
	return (...localizables) => localizables[0]?.defaults?.[locale.language] ?? localizables[0]?.key;
}

function renderErrorPanelWithError(error: unknown, locale: Locale = US_LOCALE, localizer?: Localizer) {
	const activity = createActivity({
		id: activityId,
		activityDataHolder: { error: error as Activity.Error }
	});
	const store = createGeneralStore({ activities: [activity] });
	const dataFormats = defaultDataFormats(locale);
	const localizerContextValue: LocalizerContextProps = {
		locale,
		dataFormats,
		conversion: defaultValueConversion(dataFormats),
		localizer: localizer ?? defaultLocalizer(locale)
	};

	return render(
		<Provider store={store}>
			<TestWrapper>
				<LocalizerContext.Provider value={localizerContextValue}>
					<ErrorPanel activityId={activityId} />
				</LocalizerContext.Provider>
			</TestWrapper>
		</Provider>
	);
}

function renderErrorPanel(locale: Locale, localizer: Localizer) {
	const serverError = createJsonRpc2ResponseError("ERROR", "link-validation");

	renderErrorPanelWithError(createSavingFailedError(serverError), locale, localizer);
}

function errorLocalizableCalls(
	localizer: ReturnType<typeof vi.fn<Localizer>>,
	key: "title-link-validation" | "description-link-validation"
) {
	return localizer.mock.calls.filter(([localizable]) => localizable.key === key);
}

describe("ErrorPanel", () => {
	test("files the server's fallback text under the active non-English language", () => {
		const localizer = vi.fn<Localizer>((_localizable) => "localized");

		renderErrorPanel({ language: "de", country: "DE" }, localizer);

		const titleCalls = errorLocalizableCalls(localizer, "title-link-validation");
		const descriptionCalls = errorLocalizableCalls(localizer, "description-link-validation");

		expect(titleCalls).toHaveLength(1);
		expect(titleCalls[0]?.[0].defaults).toStrictEqual({ de: "link-validation" });
		expect(descriptionCalls).toHaveLength(1);
		expect(descriptionCalls[0]?.[0].defaults).toStrictEqual({ de: "link-validation" });
	});

	test("keeps the English defaults key unchanged (regression guard)", () => {
		const localizer = vi.fn<Localizer>((_localizable) => "localized");

		renderErrorPanel(US_LOCALE, localizer);

		const titleCalls = errorLocalizableCalls(localizer, "title-link-validation");
		const descriptionCalls = errorLocalizableCalls(localizer, "description-link-validation");

		expect(titleCalls).toHaveLength(1);
		expect(titleCalls[0]?.[0].defaults).toStrictEqual({ en: "link-validation" });
		expect(descriptionCalls).toHaveLength(1);
		expect(descriptionCalls[0]?.[0].defaults).toStrictEqual({ en: "link-validation" });
	});

	test("renders a generic box for RELATIONSHIP_UNEXPECTED_ERROR with the cause message as detail", () => {
		const localizer = vi.fn<Localizer>(defaultLocalizer(US_LOCALE));

		renderErrorPanelWithError(createUnexpectedError("boom"), US_LOCALE, localizer);

		const titleCalls = localizer.mock.calls.filter(
			([localizable]) => localizable.key === "crud.error.unexpected.title"
		);

		expect(titleCalls).toHaveLength(1);
		expect(screen.getByText("Saving failed")).toBeInTheDocument();
		expect(screen.getByText("boom")).toBeInTheDocument();
	});

	test("renders the generic box for an unrecognized errorCode", () => {
		renderErrorPanelWithError({ errorCode: "SOME_OTHER_ERROR_CODE" });

		expect(screen.getByText("Saving failed")).toBeInTheDocument();
	});

	test("renders the generic box with the raw Error's message when SAVING_FAILED_ERROR carries an unclassifiable Error", () => {
		renderErrorPanelWithError(createSavingFailedError(new Error("legacy failure")));

		expect(screen.getByText("Saving failed")).toBeInTheDocument();
		expect(screen.getByText("legacy failure")).toBeInTheDocument();
	});

	test("renders the generic box with the raw Error's message when the activity error itself is an unclassifiable Error", () => {
		renderErrorPanelWithError(new Error("delete failed"));

		expect(screen.getByText("Saving failed")).toBeInTheDocument();
		expect(screen.getByText("delete failed")).toBeInTheDocument();
	});

	test("renders nothing for the already-reported sentinel ({})", () => {
		const { container } = renderErrorPanelWithError({});

		expect(container).toBeEmptyDOMElement();
	});

	test("renders nothing for the already-reported sentinel (SAVING_FAILED_ERROR with empty content)", () => {
		const { container } = renderErrorPanelWithError(createSavingFailedError({}));

		expect(container).toBeEmptyDOMElement();
	});

	test("renders the generic box when a RELATIONSHIP_SERVER_ERROR entry carries no Exception data", () => {
		renderErrorPanelWithError(createRelationshipServerError([createJsonRpc2ResponseErrorWithoutExceptionData()]));

		expect(screen.getByText("Saving failed")).toBeInTheDocument();
	});

	test("keeps INTERNAL_CLIENT_ERROR rendering unchanged (regression guard)", () => {
		renderErrorPanelWithError(createInternalClientError("Mock Internal client error"));

		expect(screen.getByText("Mock Internal client error")).toBeInTheDocument();
	});

	test("renders the German generic box under a de locale", () => {
		renderErrorPanelWithError(createUnexpectedError("boom"), { language: "de", country: "DE" });

		expect(screen.getByText("Speichern fehlgeschlagen")).toBeInTheDocument();
		expect(
			screen.getByText("Die Daten konnten aufgrund eines unerwarteten Fehlers nicht gespeichert werden.")
		).toBeInTheDocument();
	});

	test("renders the raw resource keys without crashing under a locale with no entry of its own", () => {
		renderErrorPanelWithError(createUnexpectedError("boom"), { language: "fr", country: "FR" });

		expect(screen.getByText("crud.error.unexpected.title")).toBeInTheDocument();
		expect(screen.getByText("crud.error.unexpected.description")).toBeInTheDocument();
		expect(screen.getByText("boom")).toBeInTheDocument();
	});

	test("hands the generic title localizable a bilingual defaults payload", () => {
		const localizer = vi.fn<Localizer>(defaultLocalizer(US_LOCALE));

		renderErrorPanelWithError(createUnexpectedError("boom"), US_LOCALE, localizer);

		const titleCalls = localizer.mock.calls.filter(
			([localizable]) => localizable.key === "crud.error.unexpected.title"
		);

		expect(titleCalls).toHaveLength(1);
		expect(titleCalls[0]?.[0].defaults).toMatchObject({
			en: "Saving failed",
			de: "Speichern fehlgeschlagen"
		});
	});

	test("renders the Data Services message as the detail when a RELATIONSHIP_SERVER_ERROR entry carries no Exception data", () => {
		renderErrorPanelWithError(
			createRelationshipServerError([createJsonRpc2ResponseErrorWithoutExceptionData("DS said no")])
		);

		expect(screen.getByText("Saving failed")).toBeInTheDocument();
		expect(screen.getByText("DS said no")).toBeInTheDocument();
	});

	test("renders the Data Services message as the detail when SAVING_FAILED_ERROR content is an array of Exception-less entries", () => {
		renderErrorPanelWithError(createSavingFailedError([createJsonRpc2ResponseErrorWithoutExceptionData("DS said no")]));

		expect(screen.getByText("Saving failed")).toBeInTheDocument();
		expect(screen.getByText("DS said no")).toBeInTheDocument();
	});

	test("files the Data Services detail text under the active language, overridable", () => {
		const localizer = vi.fn<Localizer>(defaultLocalizer({ language: "de", country: "DE" }));

		renderErrorPanelWithError(
			createRelationshipServerError([createJsonRpc2ResponseErrorWithoutExceptionData("DS said no")]),
			{ language: "de", country: "DE" },
			localizer
		);

		const detailCalls = localizer.mock.calls.filter(
			([localizable]) => localizable.key === "crud.error.unexpected.detail"
		);

		expect(detailCalls).toHaveLength(1);
		expect(detailCalls[0]?.[0].defaults).toStrictEqual({ de: "DS said no" });
	});

	test("de-duplicates repeated Data Services messages into a single detail", () => {
		renderErrorPanelWithError(
			createRelationshipServerError([
				createJsonRpc2ResponseErrorWithoutExceptionData("DS said no"),
				createJsonRpc2ResponseErrorWithoutExceptionData("DS said no"),
				createJsonRpc2ResponseErrorWithoutExceptionData("DS said no")
			])
		);

		expect(screen.getAllByText("DS said no")).toHaveLength(1);
	});

	test("renders no detail and makes no detail-key localizer call when the Data Services message is empty", () => {
		const localizer = vi.fn<Localizer>(defaultLocalizer(US_LOCALE));

		renderErrorPanelWithError(
			createRelationshipServerError([createJsonRpc2ResponseErrorWithoutExceptionData("")]),
			US_LOCALE,
			localizer
		);

		const detailCalls = localizer.mock.calls.filter(
			([localizable]) => localizable.key === "crud.error.unexpected.detail"
		);

		expect(screen.getByText("Saving failed")).toBeInTheDocument();
		expect(detailCalls).toHaveLength(0);
	});

	test("keeps the raw client-side cause text for RELATIONSHIP_UNEXPECTED_ERROR unlocalized (regression)", () => {
		const localizer = vi.fn<Localizer>(defaultLocalizer(US_LOCALE));

		renderErrorPanelWithError(createUnexpectedError("boom"), US_LOCALE, localizer);

		const detailCalls = localizer.mock.calls.filter(
			([localizable]) => localizable.key === "crud.error.unexpected.detail"
		);

		expect(screen.getByText("boom")).toBeInTheDocument();
		expect(detailCalls).toHaveLength(0);
	});
});
