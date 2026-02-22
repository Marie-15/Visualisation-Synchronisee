import './App.css';
import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import ScatterplotContainer from './components/scatterplot/ScatterplotContainer';
import HierarchyContainer from './components/hierarchy/HierarchyContainer';
import { getDataSet } from './redux/DataSetSlice';

// here import other dependencies

// a component is a piece of code which render a part of the user interface
function App() {
  const dispatch = useDispatch();
  const [hierarchyLayout, setHierarchyLayout] = useState('pack');

  // every time the component re-render
  useEffect(()=>{
      console.log("App useEffect (called each time App re-renders)");
  }); // if no second parameter, useEffect is called at each re-render

  useEffect(() => {
      dispatch(getDataSet());
  }, [dispatch]);

  return (
    <div className="App">
        <div className="toolbar">
          <label htmlFor="layoutSelect">Hierarchical layout:</label>
          <select
            id="layoutSelect"
            value={hierarchyLayout}
            onChange={(event) => setHierarchyLayout(event.target.value)}
          >
            <option value="pack">Pack</option>
            <option value="treemap">Treemap</option>
          </select>
        </div>
        <div id={"MultiviewContainer"} className={"row"}>
          <ScatterplotContainer
            xAttributeName="population"
            yAttributeName="ViolentCrimesPerPop"
          />
          <HierarchyContainer layoutType={hierarchyLayout} />
        </div>
    </div>
  );
}

export default App;
