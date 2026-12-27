import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SurveyShell, { Notice } from '../SurveyShell';
import { SurveyForm } from '../SurveyPage';
import { AdminGate, LoadError } from './ui';
import { fetchSurveyData, submitTestResponse } from '../api';

const Test = () => {
    const { surveyId } = useParams();
    const navigate = useNavigate();
    const [state, setState] = useState({});
    useEffect(() => { fetchSurveyData(surveyId).then(({ survey }) => setState({ survey })).catch((error) => setState({ error })); }, [surveyId]);
    if (state.error) return <LoadError error={state.error} />;
    if (!state.survey) return <Notice title="설문을 불러오고 있습니다" />;
    return (
        <SurveyForm
            survey={state.survey}
            draftKey={`survey-draft-${surveyId}-test`}
            submit={(rid, body) => submitTestResponse(surveyId, rid, body)}
            onDone={() => navigate(`/survey/${surveyId}/complete`, { replace: true, state: { test: true } })}
        />
    );
};

const SurveyTest = () => <SurveyShell test><AdminGate><Test /></AdminGate></SurveyShell>;
export default SurveyTest;
